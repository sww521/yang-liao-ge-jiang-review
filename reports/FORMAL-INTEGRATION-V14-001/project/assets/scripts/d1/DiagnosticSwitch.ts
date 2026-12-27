// Unique diagnostic switch source. Default is the FORMAL build:
// diagnostic closed. The E4-ReleaseDiagnostic test package replaces
// ONLY this file (target='E4-ReleaseDiagnostic', diagnostic=true);
// formal builds must never ship that variant.
import type { DiagnosticConfig } from './BuildGate';
export const DIAGNOSTIC_CONFIG:DiagnosticConfig=Object.freeze({target:'formal',diagnostic:false});
