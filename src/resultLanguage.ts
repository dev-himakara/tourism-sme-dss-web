import type { AssessedDivision, RankFactor } from "./api";

const ordinalRules = new Intl.PluralRules("en", { type: "ordinal" });
const ordinalEndings = { one: "st", two: "nd", few: "rd", other: "th", zero: "th", many: "th" };

export function ordinal(rank: number) {
  return `${rank}${ordinalEndings[ordinalRules.select(rank)]}`;
}

const reasons: Record<string, string> = {
  INSUFFICIENT_COVERAGE: "Business listings for this area were too limited for a reliable comparison.",
  LIMITED_SOURCE_COVERAGE: "Business listings for this area were too limited for a reliable comparison.",
  MISSING_REQUIRED_INPUT: "Some information needed to compare this area was missing.",
  MISSING_COVERAGE_METADATA: "The assessment could not confirm how complete the local business listings were.",
  UNRECOGNIZED_COVERAGE_METADATA: "The assessment could not confirm how complete the local business listings were.",
};

export function withholdingReasons(row: AssessedDivision) {
  if (row.reason_codes.length === 0) return ["A reason for withholding the rank is unavailable."];
  const fallback = row.readiness_status === "INVALID_INPUT"
    ? "Some of the recorded information could not be used to compare this area."
    : "There was too little usable evidence to compare this area reliably.";
  return [...new Set(row.reason_codes.map((code) => reasons[code] ?? fallback))];
}

export function withholdingTopics(row: AssessedDivision) {
  const topics = row.affected_inputs.flatMap((input) => {
    if (/^business_(count|density)_Accommodation$|^direct_competitor_density$/.test(input)) return ["competing accommodation businesses"];
    if (/^business_(count|density)_|^complementary_business_count$/.test(input)) return ["other local businesses"];
    if (input === "distance_to_main_road_m") return ["road access"];
    if (input === "distance_to_bus_station_m") return ["access to bus stations"];
    if (input === "distance_to_railway_station_m") return ["access to railway stations"];
    if (input === "accessibility_aggregate") return ["transport access"];
    if (/^relevant_attraction_|(?:Coastal_Asset|Nature_Asset|Cultural_Attraction|Tourism_Activity)/.test(input)) {
      return ["local attractions"];
    }
    return [];
  });
  return new Intl.ListFormat("en", { type: "conjunction" }).format([...new Set(topics)]);
}

const factorLabels: Record<string, { name: string; lower: string; higher: string }> = {
  direct_competitor_density: {
    name: "competition from similar businesses",
    lower: "A lower concentration of competing businesses",
    higher: "A higher concentration of competing businesses",
  },
  complementary_business_count: {
    name: "businesses that complement the proposed business",
    lower: "Fewer businesses offering services that complement the proposed business",
    higher: "More businesses offering services that complement the proposed business",
  },
  relevant_attraction_distance_min: {
    name: "distance to the nearest relevant attraction",
    lower: "A shorter distance to the nearest relevant attraction",
    higher: "A longer distance to the nearest relevant attraction",
  },
  relevant_attraction_count_2km: {
    name: "relevant attractions nearby",
    lower: "Fewer relevant attractions within 2 km",
    higher: "More relevant attractions within 2 km",
  },
  accessibility_aggregate: {
    name: "access to transport links",
    lower: "A shorter combined distance to transport links",
    higher: "A longer combined distance to transport links",
  },
};

export function describeFactor(factor: RankFactor, favourable: boolean) {
  const labels = factorLabels[factor.id];
  if (!labels) return null;
  if (factor.relation) return `${labels[factor.relation]}.`;
  return `The assessment rated ${labels.name} ${favourable ? "more" : "less"} favourably here.`;
}

const measurementNumber = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 2 });
export const formatPoints = (value: number) => value > 0 && value < 0.01 ? "less than 0.01" : measurementNumber.format(value);

export function factorName(id: string) {
  return factorLabels[id]?.name ?? id.replaceAll("_", " ");
}

export function formatMeasurement(value: number, unit: string | null) {
  if (unit === "m" && value >= 1000) return `${measurementNumber.format(value / 1000)} km`;
  const label = unit === "businesses/km2" ? "businesses per km²" : unit === "POIs" ? "attractions" : unit;
  if (value === 1 && (label === "businesses" || label === "attractions")) return `1 ${label === "businesses" ? "business" : "attraction"}`;
  return [measurementNumber.format(value), label].filter(Boolean).join(" ");
}

export function describeMeasurement(id: string, measurement: string) {
  switch (id) {
    case "direct_competitor_density": return `The assessment recorded ${measurement} competing in the same line of business`;
    case "complementary_business_count": return `The assessment counted ${measurement} offering services that could complement the proposed business`;
    case "relevant_attraction_distance_min": return `The nearest relevant attraction was ${measurement} away`;
    case "relevant_attraction_count_2km": return `The assessment counted ${measurement} within 2 km`;
    case "accessibility_aggregate": return `The recorded distances to transport links added up to ${measurement}`;
    default: return `The recorded value was ${measurement}`;
  }
}

export function describeSource(type: string, label: string | null, value: string) {
  const group = label?.toLowerCase();
  switch (type) {
    case "NearestMainRoadDistance": return `Nearest main road (${value})`;
    case "NearestBusStationDistance": return `Nearest bus station (${value})`;
    case "NearestRailwayStationDistance": return `Nearest railway station (${value})`;
    case "BusinessCount": return `${value} in ${group ?? "the recorded category"}`;
    case "BusinessDensity": return `${value} in ${group ?? "the recorded category"}`;
    case "NearestAttractionDistance": return `Nearest ${group ?? "attraction"} (${value})`;
    case "POIGroupSpecificAttractionCount": return `${value} in the ${group ?? "recorded"} group`;
    default: return null;
  }
}
