// A compile-time fixture, not a unit test: vitest does not type-check, so `npm run test:types` compiles it.
// It guards that calculateValuesOnComplete() is public: an application calls it before it sends survey.data
// of a survey that is not completed yet (partial saves).
import { SurveyModel } from "../../src/survey";

export function getDataToSend(survey: SurveyModel): any {
  survey.calculateValuesOnComplete();
  return survey.data;
}
