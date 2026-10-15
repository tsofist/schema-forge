import { asArray } from '@tsofist/stem/lib/as-array';
import { raise } from '@tsofist/stem/lib/error';
import { JSONSchemaFaker } from 'json-schema-faker';
import { loadEsm } from 'load-esm';
import { SFG_EXTRA_TAGS } from '../schema-generator/types';
import type { SchemaForgeRegistry } from '../schema-registry/types';
import { EmbeddedFakerModules } from './modules';
import type { FakeGeneratorHost, FakeGeneratorLocaleName, FakeGeneratorOptions } from './types';

export function createFakeGeneratorHost(
    source: SchemaForgeRegistry,
    options: FakeGeneratorOptions = {},
): FakeGeneratorHost {
    const rebuild = (): FakeGeneratorHost => {
        const schemaRegistry = source;

        const faker = new FakerJS.Faker({
            locale: asArray<FakeGeneratorLocaleName>(
                options.locale || ['en' satisfies FakeGeneratorLocaleName],
            ).map((name) => FakerJS.allLocales[name]),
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

const FakerJS = (() => {
    type M = typeof import('@faker-js/faker');

    let module: M;
    const libName = '@faker-js/faker';

    void loadEsm<M>(libName).then((mod) => {
        module = mod;
    });

    return {
        get module() {
            return module || raise(`${libName} not loaded yet`);
        },

        get Faker() {
            return this.module.Faker;
        },

        get allLocales() {
            return this.module.allLocales;
        },
    };
})();
