import { raise } from '@tsofist/stem/lib/error';
import { noop } from '@tsofist/stem/lib/noop';

export function getSchemaForgeFakerJS(): FakerJSModule {
    return currentModule ?? raise(`${LibName} not loaded yet`);
}

export function assignSchemaForgeFakerJS(value: unknown): FakerJSModule {
    currentModule = (value as FakerJSModule) || raise(`Failed to assign ${LibName} module`);
    return currentModule;
}

export async function resolveSchemaForgeFakerJS(): Promise<FakerJSModule> {
    if (!currentModule) {
        if (IsJestEnv) {
            const { loadEsm } = await import('load-esm');
            await loadEsm<FakerJSModule>(LibName).then(assignSchemaForgeFakerJS);
        } else {
            // browser/bundler/etc
            await import(LibName).then(assignSchemaForgeFakerJS).catch(noop);
        }
    }

    return currentModule ?? raise(`${LibName} not loaded`);
}

let currentModule: FakerJSModule | undefined;

const LibName = '@faker-js/faker';
const IsJestEnv =
    typeof process !== 'undefined' && (!!process.env.JEST_WORKER_ID || !!process.env.TS_JEST);

type FakerJSModule = typeof import('@faker-js/faker');
