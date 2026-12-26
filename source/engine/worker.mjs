import { scan, sample } from './scan.mjs';
import { InputError } from './input.mjs';

self.onmessage = async ({data}) => {
  try {
    const result = data.sample === true ? sample() : await scan(data);
    self.postMessage({result});
  } catch (error) {
    self.postMessage({error:error instanceof InputError ? error.message : 'Could not finish the check. Try again with one source.'});
  }
};
