// Hidden achievement bonus group definitions (Task 4).
// Source of truth: Game Rules & Data page in Notion. These lists, point
// values, and pop-up texts are copied exactly from that page — never invent
// scoring, colors, or region lists. If a number here ever conflicts with the
// Game Rules & Data page, the page wins.
//
// A region counts toward a group when it has at least one plate marked
// (car and/or truck). A group is complete when every listed region counts.

export interface BonusGroup {
  /** Stable identifier, e.g. "new-england". */
  id: string;
  /** Display name, e.g. "New England". */
  name: string;
  /** Region IDs that must all be marked for the group to complete. */
  regionIds: readonly string[];
  /** Points awarded while the group is complete (current trip only). */
  points: number;
  /** Exact pop-up text shown when the bonus is newly earned. */
  popupText: string;
}

export const BONUS_GROUPS: readonly BonusGroup[] = [
  {
    id: "new-england",
    name: "New England",
    regionIds: ["ME", "NH", "VT", "MA", "RI", "CT"],
    points: 30,
    popupText: "New England Complete — +30",
  },
  {
    id: "mid-atlantic",
    name: "Mid-Atlantic",
    regionIds: ["NY", "NJ", "PA", "DE", "MD", "DC"],
    points: 30,
    popupText: "Mid-Atlantic Complete — +30",
  },
  {
    id: "southeast",
    name: "Southeast",
    regionIds: ["VA", "NC", "SC", "GA", "FL", "AL", "MS", "LA"],
    points: 40,
    popupText: "Southeast Complete — +40",
  },
  {
    id: "midwest",
    name: "Midwest",
    regionIds: ["OH", "MI", "IN", "IL", "WI", "MN", "IA", "MO"],
    points: 40,
    popupText: "Midwest Complete — +40",
  },
  {
    id: "great-plains",
    name: "Great Plains",
    regionIds: ["ND", "SD", "NE", "KS", "OK"],
    points: 25,
    popupText: "Great Plains Complete — +25",
  },
  {
    id: "southwest",
    name: "Southwest",
    regionIds: ["TX", "NM", "AZ", "UT", "CO", "NV"],
    points: 30,
    popupText: "Southwest Complete — +30",
  },
  {
    id: "west-coast",
    name: "West Coast",
    regionIds: ["CA", "OR", "WA"],
    points: 20,
    popupText: "West Coast Complete — +20",
  },
  {
    id: "canada",
    name: "Canada",
    regionIds: ["AB", "BC", "MB", "NB", "NL", "NS", "ON", "PE", "QC", "SK"],
    points: 50,
    popupText: "Canada Complete — +50",
  },
  {
    id: "alaska-hawaii",
    name: "Alaska + Hawaii",
    regionIds: ["AK", "HI"],
    points: 15,
    popupText: "Alaska & Hawaii — +15",
  },
  {
    id: "east-coast",
    name: "East Coast",
    regionIds: ["ME", "NH", "MA", "RI", "CT", "NY", "NJ", "DE", "MD", "VA", "NC", "SC", "GA", "FL"],
    points: 40,
    popupText: "East Coast Complete — +40",
  },
  {
    id: "northern-border",
    name: "Northern Border",
    regionIds: ["WA", "ID", "MT", "ND", "MN", "MI", "NY", "VT", "NH", "ME", "AK", "BC", "AB", "SK", "MB", "ON", "QC", "NB"],
    points: 35,
    popupText: "Northern Border — +35",
  },
  {
    id: "southern-border",
    name: "Southern Border",
    regionIds: ["CA", "AZ", "NM", "TX"],
    points: 20,
    popupText: "Southern Border — +20",
  },
];
