import { mkdirSync } from 'node:fs';
import { setTimeout } from 'node:timers/promises';

// Advance node_modules/ mtime past node_modules/.package-lock.json,
// simulating tools like Vitest/Vite/Knip writing caches into node_modules/.
await setTimeout(1100);
mkdirSync('node_modules/.cache', { recursive: true });
