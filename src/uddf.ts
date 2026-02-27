import { Parser, type ParserOptions } from 'xml2js';

export type Unit = 'si' | 'metric' | 'imperial';
const VALID_UNITS: ReadonlySet<Unit> = new Set(['si', 'metric', 'imperial']);

export interface ParseUDDFResult {
	unit: Unit;
	data: Record<string, unknown>;
}

type JsonRecord = Record<string, unknown>;
type ParserOptionsWithIgnoreNamespaces = ParserOptions & { ignoreNamespaces?: boolean };

export async function parseUDDF(xmlData: string, unit?: Unit): Promise<ParseUDDFResult> {
	if (typeof xmlData !== 'string' || xmlData.trim() === '') {
		throw new TypeError('parseUDDF expected a non-empty XML string.');
	}
	if (unit !== undefined && !VALID_UNITS.has(unit)) {
		throw new RangeError(`Invalid unit "${String(unit)}". Expected one of: si, metric, imperial.`);
	}

	const parserOptions: ParserOptionsWithIgnoreNamespaces = {
		explicitArray: false,
		mergeAttrs: true,
		ignoreNamespaces: true
	};
	const parser = new Parser(parserOptions);
	const shouldConvert = unit === 'metric' || unit === 'imperial';
	const resolvedUnit: Unit = shouldConvert ? unit : 'si';

	return parser.parseStringPromise(xmlData).then((result: unknown) => {
		const cloned = JSON.parse(JSON.stringify(result)) as JsonRecord;

		function convertDiveSection(obj: unknown): unknown {
			if (Array.isArray(obj)) {
				return obj.map(convertDiveSection);
			}
			if (obj && typeof obj === 'object') {
				const inputObj = obj as JsonRecord;
				const newObj: JsonRecord = {};
				Object.keys(inputObj).forEach((key) => {
					newObj[key] = formatParameterValue(key, convertDiveSection(inputObj[key]), unit);
				});
				return newObj;
			}
			return obj;
		}

		const uddf = cloned.uddf as JsonRecord | undefined;
		const profiledata = uddf?.profiledata as JsonRecord | undefined;

		if (profiledata && Object.prototype.hasOwnProperty.call(profiledata, 'repetitiongroup')) {
			const groups = ensureArray<JsonRecord>(profiledata.repetitiongroup);
			profiledata.repetitiongroup = groups.map((group) => {
				if (!Object.prototype.hasOwnProperty.call(group, 'dive')) {
					return group;
				}
				const dives = ensureArray<JsonRecord>(group.dive);
				const normalizedDives = shouldConvert ? dives.map((dive) => convertDiveSection(dive) as JsonRecord) : dives;
				group.dive = normalizedDives.map(normalizeDiveArrays);
				return group;
			});
		}

		return { unit: resolvedUnit, data: cloned };
	}).catch((error: unknown) => {
		const message = error instanceof Error ? error.message : String(error);
		throw new Error(`Failed to parse UDDF XML: ${message}`);
	});
}

function ensureArray<T>(val: unknown): T[] {
	if (val === undefined) return [];
	return Array.isArray(val) ? (val as T[]) : [val as T];
}

function normalizeDiveArrays(dive: JsonRecord): JsonRecord {
	const samples = dive.samples;
	if (!samples || typeof samples !== 'object') return dive;

	const samplesObj = samples as JsonRecord;
	if (Object.prototype.hasOwnProperty.call(samplesObj, 'waypoint')) {
		samplesObj.waypoint = ensureArray(samplesObj.waypoint);
	}
	return dive;
}

function formatParameterValue(key: string, value: unknown, unit?: Unit): unknown {
	if (value && typeof value === 'object') return value;

	const normKey = key.toLowerCase();
	let numericOrOriginal: unknown = value;
	if (typeof value === 'string' && !isNaN(Number(value)) && value.trim() !== '') {
		numericOrOriginal = parseFloat(value);
	}
	const numericValue = typeof numericOrOriginal === 'number' ? numericOrOriginal : NaN;

	switch (normKey) {
		case 'airtemperature':
		case 'lowesttemperature':
		case 'temperature':
			if (unit === 'metric') {
				return numericValue - 273.15;
			}
			if (unit === 'imperial') {
				return Math.round(((numericValue - 273.15) * 9) / 5 + 32);
			}
			return numericOrOriginal;
		case 'breathingconsumptionvolume':
		case 'breathingconsumptionvolumebegin':
		case 'breathingconsumptionvolumeend':
		case 'breathingconsumptionvolumestep':
		case 'tankvolume':
		case 'tankvolumebegin':
		case 'tankvolumeend':
		case 'tankvolumestep':
		case 'totallungcapacity':
		case 'vitalcapacity':
			if (unit === 'metric') {
				return Math.round(numericValue * 1000);
			}
			if (unit === 'imperial') {
				return Math.round(numericValue * 35.3147 * 1000) / 1000;
			}
			return numericOrOriginal;
		case 'altitude':
		case 'altitudeofexposure':
		case 'arealength':
		case 'averagedepth':
		case 'averagevisibility':
		case 'beam':
		case 'dcalarmdepth':
		case 'depth':
		case 'divedepthbegin':
		case 'divedepthend':
		case 'divedepthstep':
		case 'draught':
		case 'equivalentairdepth':
		case 'focallength':
		case 'focusingdistance':
		case 'greatestdepth':
		case 'height':
		case 'length':
		case 'maximumdepth':
		case 'maximumoperatingdepth':
		case 'maximumvisibility':
		case 'minimumdepth':
		case 'minimumvisibility':
		case 'r0':
		case 'setdcaltitude':
		case 'setdcdivedepthalarm':
		case 'size':
		case 'visibility':
		case 'wayaltitude':
			if (unit === 'imperial') {
				return Math.round(numericValue * 3.28084);
			}
			return numericOrOriginal;
		case 'calculatedpo2':
		case 'highestpo2':
		case 'measuredpo2':
		case 'pressuredrop':
		case 'surfacepressure':
		case 'tankpressureend':
		case 'tankpressurereserve':
		case 'tankpressure':
		case 'tankpressurebegin':
			if (unit === 'imperial') {
				return Math.round(numericValue * 0.0001450377);
			}
			if (unit === 'metric') {
				return Math.round(numericValue / 100000);
			}
			return numericOrOriginal;
		case 'bottomtimemaximum':
		case 'bottomtimeminimum':
		case 'bottomtimestepbegin':
		case 'bottomtimestepend':
		case 'desaturationtime':
		case 'diveduration':
		case 'divetime':
		case 'nodecotime':
		case 'noflighttime':
		case 'passedtime':
		case 'remainingbottomtime':
		case 'remainingo2time':
		case 'surfaceintervalbeforealtitudeexposure':
		case 'timespan':
		case 'timespanbeforedive':
		case 'totallengthofexposure':
			if (unit === 'imperial') {
				if (numericValue === 0) return 0;
				if (numericValue < 60) {
					return `0:${String(Math.round(numericValue)).padStart(2, '0')}`;
				}
				return Math.round(numericValue / 60);
			}
			return numericOrOriginal;
		case 'displacement':
		case 'leadquantity':
		case 'tonnage':
		case 'weight':
			if (unit === 'imperial') {
				return Math.round(numericValue * 2.20462);
			}
			return numericOrOriginal;
		case 'density':
			if (unit === 'imperial') {
				return Math.round(numericValue * 0.062428);
			}
			return numericOrOriginal;
		case 'lightintensity':
			if (unit === 'imperial') {
				return Math.round(numericValue * 0.092903);
			}
			return numericOrOriginal;
		case 'maximumascendingrate':
			if (unit === 'imperial') {
				return Math.round(numericValue * 3.28084 * 100) / 100;
			}
			return numericOrOriginal;
		default:
			if (value && typeof value === 'object') {
				const valueObj = value as JsonRecord;
				if (valueObj.type && normKey === 'divemode') {
					return `Type: ${String(valueObj.type)}`;
				}
				if (valueObj.ref && normKey === 'switchmix') {
					return `Ref: ${String(valueObj.ref)}`;
				}
			}
			return numericOrOriginal;
	}
}
