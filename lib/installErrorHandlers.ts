import { installErrorHandlers } from './errorReporter';

// Imported for this effect, first, by the root layout: imports run in order, so what fails in the
// modules after it is already recorded.
installErrorHandlers();
