/**
 * Oversight as Structure, Reports and Updates (Pastor, 20 October; built from
 * the approved mockup). Groups open one level, to their members, never deeper;
 * "Their groups" opens the groups someone leads as a view of its own
 * (`?under=`). Reports name only what's missing; Updates is the old "Needs
 * you", oldest first, ticked off with Done.
 *
 * The views live in `./group-oversight/`; this module keeps the import path.
 */

export { OTHER_GROUPS_PATH, OTHER_REPORTS_PATH, OVERSIGHT_PATH } from "./group-oversight/model";
export { OversightOtherGroups, OversightStructure } from "./group-oversight/structure";
export { OversightOtherReports, OversightReports } from "./group-oversight/reports";
export { OversightUpdates } from "./group-oversight/updates";
export { GroupOversightBranch, GroupQuestionsWaiting } from "./group-oversight/branch";
