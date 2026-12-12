import { register } from 'node:module';

register('./support/loader.mjs', import.meta.url);