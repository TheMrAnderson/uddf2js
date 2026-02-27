# uddf2js
[![CI](https://github.com/TheMrAnderson/uddf2js/actions/workflows/ci.yml/badge.svg)](https://github.com/TheMrAnderson/uddf2js/actions/workflows/ci.yml)

Parse UDDF XML dive logs to JavaScript objects with optional unit conversion.

## Features

- Parses UDDF (Universal Dive Data Format) XML files
- Returns raw SI values by default, with optional metric/imperial conversion
- Always returns arrays for `repetitiongroup`, `dive`, and `samples.waypoint`
- Validates inputs and throws explicit errors for invalid XML/unit inputs
- Robust against missing sections

## Installation

```sh
npm install uddf2js
```

## Usage (conversion optional)

```js
const { parseUDDF } = require('uddf2js');
const fs = require('fs');

const xmlData = fs.readFileSync('mydive.uddf', 'utf8');

// Convert to metric
parseUDDF(xmlData, 'metric').then(result => {
  console.log(result.unit); // 'metric'
  const waypoint = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint[0];
  console.log(waypoint.depth); // meters
});

// No conversion: raw SI as stored in UDDF
parseUDDF(xmlData).then(result => {
  console.log(result.unit); // 'si'
  const waypoint = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint[0];
  console.log(waypoint.depth); // often string from XML, e.g. '10'
});
```

## Waypoint Array Guarantee

`samples.waypoint` is always an array, even when only one waypoint exists in the XML.

```js
const singleWaypointXml = `<?xml version="1.0" encoding="utf-8"?>
<uddf>
  <profiledata>
    <repetitiongroup>
      <dive>
        <samples>
          <waypoint><depth>10</depth></waypoint>
        </samples>
      </dive>
    </repetitiongroup>
  </profiledata>
</uddf>`;

const result = await parseUDDF(singleWaypointXml);
console.log(Array.isArray(result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint)); // true
```

## Unit Options (when conversion is requested)

- `'si'` (default): raw SI values from UDDF (no conversion pass)
- `'metric'`: Celsius, liters, meters, bar
  - seconds are not converted to minutes
- `'imperial'`: Fahrenheit, cubic feet, feet, PSI
  - seconds are converted to minutes, but if it's between 1 and 59 seconds, it will be a string like `'0:ss'`

## API

`parseUDDF(xmlData, unit)`

- `xmlData`: String containing UDDF XML
- `unit`: `'si' | 'metric' | 'imperial'` (optional)
  - omit or pass `'si'`: no conversion pass
  - pass `'metric'` or `'imperial'`: convert supported numeric fields
- Returns: Promise resolving to `{ unit, data }`

### Errors

- Throws `TypeError` when `xmlData` is missing/empty.
- Throws `RangeError` when `unit` is not one of `'si' | 'metric' | 'imperial'`.
- Throws `Error` prefixed with `Failed to parse UDDF XML:` for parse failures.

## Quality Gates

- `npm run lint`: ESLint static checks (0 warnings allowed)
- `npm run typecheck`: strict TypeScript checks
- `npm test`: unit/integration tests
- `npm run security`: production dependency vulnerability check
- `npm run verify:version`: requires a `package.json` version bump when publish-impacting files change (CI PR gate)
- Git pre-commit hook: runs `lint-staged`, `typecheck`, and tests before commits

## License

MIT
