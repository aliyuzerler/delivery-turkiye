import { addTurkish } from './core';
import { kitTurkish, appTurkish } from './tr';

// #151: the kit's Turkish, then this app's. Import '@/i18n' (not core) wherever text is rendered.
addTurkish(kitTurkish);
addTurkish(appTurkish);

export * from './core';
export * from './device';
