// Country codes used by TMDB's configuration/countries endpoint.
const countryCodes = new Set(
  ("AD AE AF AG AI AL AM AN AO AQ AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BU BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CS CU CV CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IN IO IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SU SV SY SZ TC TD TF TG TH TJ TL TM TN TO TP TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XC XG XI XK YE YT YU ZA ZM ZR ZW").split(" "),
);

export function parseRegion(input: string | null | undefined) {
  const code = input?.trim().toUpperCase();
  return code && countryCodes.has(code) ? code : "";
}

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

export function regionName(region: string) {
  return region ? countryNames.of(region) ?? region : "Worldwide";
}

export const regionOptions = [...countryCodes]
  .map((code) => ({ code, name: regionName(code) }))
  .filter(({ code, name }) => code !== name)
  .sort((left, right) => left.name.localeCompare(right.name, "en"));
