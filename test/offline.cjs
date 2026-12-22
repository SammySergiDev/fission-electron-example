// Loaded into the main process by the smoke test so nothing can reach Fission.
globalThis.fetch = async () => { throw new Error('Offline smoke test') }
