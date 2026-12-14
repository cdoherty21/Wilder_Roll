import { registerPlugin } from '@capacitor/core';

// No web implementation: public browser gameplay does not consult a store.
export const WilderStore = registerPlugin('WilderStore');
