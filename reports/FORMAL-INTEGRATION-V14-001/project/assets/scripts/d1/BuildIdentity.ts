// Independent build identity, declared by the build entry, NOT by the
// diagnostic switch. Repository/formal default: 'formal'. The E4 test
// package replaces this file AND DiagnosticSwitch.ts; replacing only
// the switch cannot upgrade a formal build (gate rejects formal).
export const BUILD_IDENTITY:string='formal';
