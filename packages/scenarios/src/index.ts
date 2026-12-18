import { ScenarioSchema } from '@openscenario/engine';
import cafeData from './cafe.json';

export const cafe = ScenarioSchema.parse(cafeData);
