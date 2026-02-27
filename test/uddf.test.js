const { parseUDDF } = require('../dist/uddf');
const fs = require('fs');
const path = require('path');

function loadTestXml(filename) {
	return fs.readFileSync(path.join(__dirname, 'test_data', filename), 'utf8');
}

describe('parseUDDF', () => {
	test('throws for empty xml input', async () => {
		await expect(parseUDDF('')).rejects.toThrow('parseUDDF expected a non-empty XML string.');
	});

	test('throws for invalid unit', async () => {
		const xmlData = loadTestXml('sample1.uddf');
		await expect(parseUDDF(xmlData, 'kelvin')).rejects.toThrow('Invalid unit "kelvin".');
	});

	test('always returns waypoint as an array for single waypoint dives', async () => {
		const xmlData = `<?xml version="1.0" encoding="utf-8"?>
<uddf>
  <profiledata>
    <repetitiongroup>
      <dive>
        <samples>
          <waypoint>
            <divetime>0</divetime>
            <depth>10</depth>
          </waypoint>
        </samples>
      </dive>
    </repetitiongroup>
  </profiledata>
</uddf>`;
		const result = await parseUDDF(xmlData);
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(Array.isArray(waypoints)).toBe(true);
		expect(waypoints.length).toBe(1);
		expect(waypoints[0].depth).toBe('10');
	});

	test('throws useful error for malformed xml', async () => {
		await expect(parseUDDF('<uddf><profiledata>')).rejects.toThrow('Failed to parse UDDF XML:');
	});

	test('handles subsurface manually entered data', async () => {
		const xmlData = loadTestXml('subsurface_manual.uddf');
		const result = await parseUDDF(xmlData, 'imperial');
		expect(result.unit).toBe('imperial');
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(waypoints.length).toBeCloseTo(4);
		expect(waypoints[1].depth).toBeCloseTo(19, 2);
		expect(result.data.uddf.profiledata.repetitiongroup[0].dive[0].informationbeforedive).toBeDefined();
		expect(result.data.uddf.profiledata.repetitiongroup[0].dive[0].informationafterdive).toBeDefined();
		expect(result.data.uddf.profiledata.repetitiongroup[0].dive[0].tankdata).toBeDefined();
		const greatestDepth = result.data.uddf.profiledata.repetitiongroup[0].dive[0].informationafterdive.greatestdepth;
		expect(greatestDepth).toBeCloseTo(19, 2);
		const diveDuration = result.data.uddf.profiledata.repetitiongroup[0].dive[0].informationafterdive.diveduration;
		expect(diveDuration).toBeCloseTo(32,2);
	});

	test('returns SI units by default', async () => {
		const xmlData = loadTestXml('sample1.uddf');
		const result = await parseUDDF(xmlData);
		expect(result.unit).toBe('si');
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(waypoints[0].temperature).toBe('293.15');
		expect(waypoints[0].tankVolume).toBe('0.012');
		expect(waypoints[0].depth).toBe('10');
	});

	test('converts to metric units', async () => {
		const xmlData = loadTestXml('sample1.uddf');
		const result = await parseUDDF(xmlData, 'metric');
		expect(result.unit).toBe('metric');
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(waypoints[0].temperature).toBeCloseTo(20, 2);
		expect(waypoints[0].tankVolume).toBeCloseTo(12, 2);
		expect(waypoints[0].depth).toBe(10);
	});

	test('converts to imperial units', async () => {
		const xmlData = loadTestXml('sample1.uddf');
		const result = await parseUDDF(xmlData, 'imperial');
		expect(result.unit).toBe('imperial');
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(waypoints[0].temperature).toBeCloseTo(68, 2);
		expect(waypoints[0].tankVolume).toBeCloseTo(0.4238, 3);
		expect(waypoints[0].depth).toBeCloseTo(33, 2);
	});

	test('handles multiple waypoints', async () => {
		const xmlData = loadTestXml('sample1.uddf');
		const result = await parseUDDF(xmlData, 'metric');
		expect(result.unit).toBe('metric');
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(waypoints.length).toBe(2);
		expect(waypoints[1].temperature).toBeCloseTo(22, 2);
		expect(waypoints[1].tankVolume).toBeCloseTo(11, 2);
		expect(waypoints[1].depth).toBe(15);
	});

	test('handles dive computer', async () => {
		const xmlData = loadTestXml('suunto_eon.uddf');
		const result = await parseUDDF(xmlData, 'imperial');
		expect(result.unit).toBe('imperial');
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(waypoints.length).toBeCloseTo(8);
	});

	test('handles subsurface manually entered data', async () => {
		const xmlData = loadTestXml('subsurface_manual.uddf');
		const result = await parseUDDF(xmlData, 'metric');
		expect(result.unit).toBe('metric');
		const waypoints = result.data.uddf.profiledata.repetitiongroup[0].dive[0].samples.waypoint;
		expect(waypoints.length).toBeCloseTo(4);
	});
});
