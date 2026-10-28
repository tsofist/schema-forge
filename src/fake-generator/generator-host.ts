import { asArray } from '@tsofist/stem/lib/as-array';
import { noop } from '@tsofist/stem/lib/noop';
import { JSONSchemaFaker } from 'json-schema-faker';
import { SFG_EXTRA_TAGS } from '../schema-generator/types';
import type { SchemaForgeRegistry } from '../schema-registry/types';
import { getSchemaForgeFakerJS, resolveSchemaForgeFakerJS } from './engine';
import { EmbeddedFakerModules } from './modules';
import type { FakeGeneratorHost, FakeGeneratorLocaleName, FakeGeneratorOptions } from './types';

export function createFakeGeneratorHost(
    source: SchemaForgeRegistry,
    options: FakeGeneratorOptions = {},
): FakeGeneratorHost {
    const rebuild = (): FakeGeneratorHost => {
        const schemaRegistry = source;
        const { Faker, allLocales } = getSchemaForgeFakerJS();

        const faker = new Faker({
            locale: asArray<FakeGeneratorLocaleName>(
                options.locale || ['en' satisfies FakeGeneratorLocaleName],
            ).map((name) => allLocales[name]),
        });

        const generator = JSONSchemaFaker.extend('faker', () => {
            Object.assign(faker, {
                date: proxyFakerDateModule(faker.date),
            });

            for (const item of [
                //
                ...EmbeddedFakerModules,
                ...(options.setupFakerModules ?? []),
            ]) {
                const modules = item(faker);
                Object.assign(faker, modules);
            }

            return faker;
        });

        generator.option({
            alwaysFakeOptionals: true,
            refDepthMax: 1_000,
            pruneProperties: SFG_EXTRA_TAGS.filter((name) => name.startsWith('db')),
            ...options,
            resolveJsonPath: false,
        });

        return {
            rebuild,
            generator,
            faker,
            schemaRegistry,
        };
    };

    return rebuild();
}

function proxyFakerDateModule<T extends object>(obj: T): T {
    return new Proxy(obj, {
        get(target, prop, receiver) {
            const originalValue = Reflect.get(target, prop, receiver);

            if (typeof originalValue === 'function') {
                return function (this: any, ...args: any[]) {
                    const result: unknown = originalValue.apply(this, args);
                    return result instanceof Date ? result.toISOString() : result;
                };
            }

            return originalValue;
        },
    });
}

(function PreloadFakerJSModule() {
    resolveSchemaForgeFakerJS().catch(noop);
})();
