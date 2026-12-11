import { Question, SurveyModel } from "survey-core";

// The question a rendered question root stands for. Its data-name is the question's bare
// name, which in a nesting mode the survey resolves only for its own questions: an inner
// question is reached by its path of names, and a bare name may find the survey's
// namesake. The node's id is the question's renderedId, so it settles which one it is.
// A node with no id (not drawn by a renderer) is taken by its name, as before.
// The editor commit and the presence scene both use it.
export function findQuestionOfNode(survey: SurveyModel, node: Element): Question | null {
  const name = node.getAttribute("data-name");
  if (!name) return null;
  const byName = survey.getQuestionByName(name);
  const id = node.id;
  if (!id || (!!byName && byName.renderedId === id)) return byName;
  // Top-level questions only, so no page is rendered for the walk.
  const questions = survey.getAllQuestions(false, false, false);
  for (let i = 0; i < questions.length; i++) {
    if (questions[i].name === name && questions[i].renderedId === id) return questions[i];
  }
  return byName;
}
