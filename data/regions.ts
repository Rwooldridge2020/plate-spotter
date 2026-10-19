// Region data for the Plate Spotter app.
// Source of truth: Game Rules & Data page in Notion.
// All 61 regions (50 US states + DC + 10 Canadian provinces) exist from the
// very first data-seeding task onward. Never hardcode a partial region list.

export type PlateState = "unseen" | "car" | "truck" | "both";

export interface Region {
  id: string; // e.g. "CA", "ON", "DC"
  name: string;
  state: PlateState; // derived from carSeen/truckSeen, or stored directly
  carSeen: boolean;
  truckSeen: boolean;
}

// Every region starts unseen with no plates marked.
function makeRegion(id: string, name: string): Region {
  return { id, name, state: "unseen", carSeen: false, truckSeen: false };
}

export const REGIONS: Region[] = [
  // US states + District of Columbia (51)
  makeRegion("AL", "Alabama"),
  makeRegion("AK", "Alaska"),
  makeRegion("AZ", "Arizona"),
  makeRegion("AR", "Arkansas"),
  makeRegion("CA", "California"),
  makeRegion("CO", "Colorado"),
  makeRegion("CT", "Connecticut"),
  makeRegion("DE", "Delaware"),
  makeRegion("DC", "District of Columbia"),
  makeRegion("FL", "Florida"),
  makeRegion("GA", "Georgia"),
  makeRegion("HI", "Hawaii"),
  makeRegion("ID", "Idaho"),
  makeRegion("IL", "Illinois"),
  makeRegion("IN", "Indiana"),
  makeRegion("IA", "Iowa"),
  makeRegion("KS", "Kansas"),
  makeRegion("KY", "Kentucky"),
  makeRegion("LA", "Louisiana"),
  makeRegion("ME", "Maine"),
  makeRegion("MD", "Maryland"),
  makeRegion("MA", "Massachusetts"),
  makeRegion("MI", "Michigan"),
  makeRegion("MN", "Minnesota"),
  makeRegion("MS", "Mississippi"),
  makeRegion("MO", "Missouri"),
  makeRegion("MT", "Montana"),
  makeRegion("NE", "Nebraska"),
  makeRegion("NV", "Nevada"),
  makeRegion("NH", "New Hampshire"),
  makeRegion("NJ", "New Jersey"),
  makeRegion("NM", "New Mexico"),
  makeRegion("NY", "New York"),
  makeRegion("NC", "North Carolina"),
  makeRegion("ND", "North Dakota"),
  makeRegion("OH", "Ohio"),
  makeRegion("OK", "Oklahoma"),
  makeRegion("OR", "Oregon"),
  makeRegion("PA", "Pennsylvania"),
  makeRegion("RI", "Rhode Island"),
  makeRegion("SC", "South Carolina"),
  makeRegion("SD", "South Dakota"),
  makeRegion("TN", "Tennessee"),
  makeRegion("TX", "Texas"),
  makeRegion("UT", "Utah"),
  makeRegion("VT", "Vermont"),
  makeRegion("VA", "Virginia"),
  makeRegion("WA", "Washington"),
  makeRegion("WV", "West Virginia"),
  makeRegion("WI", "Wisconsin"),
  makeRegion("WY", "Wyoming"),
  // Canadian provinces (10)
  makeRegion("AB", "Alberta"),
  makeRegion("BC", "British Columbia"),
  makeRegion("MB", "Manitoba"),
  makeRegion("NB", "New Brunswick"),
  makeRegion("NL", "Newfoundland and Labrador"),
  makeRegion("NS", "Nova Scotia"),
  makeRegion("ON", "Ontario"),
  makeRegion("PE", "Prince Edward Island"),
  makeRegion("QC", "Quebec"),
  makeRegion("SK", "Saskatchewan"),
];
