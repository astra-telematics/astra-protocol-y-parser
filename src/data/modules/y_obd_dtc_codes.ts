import { BinaryReader } from 'binutils64';

const DTC_COUNT = 5;
const RAW_DTC_BYTES = 2;
const ASCII_DTC_BYTES = 5;

const DTC_SYSTEM_LETTERS = ['P', 'C', 'B', 'U'];

const toHexChar = (nibble: number): string => nibble.toString(16).toUpperCase();

/**
 * Decode a raw two-byte SAE J1979 DTC into its readable form, e.g. 0x01 0x43 -> "P0143".
 * Mirrors the firmware's j1979_decode_dtc(). 0x0000 is J1979 padding (no DTC) and decodes to ''.
 */
export function decodeJ1979Dtc (byte1: number, byte2: number): string
{
    if (byte1 === 0 && byte2 === 0) return '';

    return DTC_SYSTEM_LETTERS[(byte1 & 0xC0) >> 6]
        + ((byte1 & 0x30) >> 4)
        + toHexChar(byte1 & 0x0F)
        + toHexChar((byte2 & 0xF0) >> 4)
        + toHexChar(byte2 & 0x0F);
}

export class ProtocolYObdDtcCodes
{
    static mask: bigint = BigInt(1) << BigInt(14);

    public confirmedDtc1: string;
    public confirmedDtc2: string;
    public confirmedDtc3: string;
    public confirmedDtc4: string;
    public confirmedDtc5: string;

    constructor (
        confirmedDtc1: string,
        confirmedDtc2: string,
        confirmedDtc3: string,
        confirmedDtc4: string,
        confirmedDtc5: string
    )
    {
        this.confirmedDtc1 = confirmedDtc1;
        this.confirmedDtc2 = confirmedDtc2;
        this.confirmedDtc3 = confirmedDtc3;
        this.confirmedDtc4 = confirmedDtc4;
        this.confirmedDtc5 = confirmedDtc5;
    }

    /**
     * Protocol Y reports each DTC as two raw J1979 bytes (10-byte body).
     * A 25-byte body is the older ASCII form (5 chars per DTC) and is still accepted.
     */
    static fromModule (moduleReader: BinaryReader, bodyLength: number): ProtocolYObdDtcCodes
    {
        const dtcs: string[] = [];

        if (bodyLength >= DTC_COUNT * ASCII_DTC_BYTES)
        {
            for (let i = 0; i < DTC_COUNT; i++)
            {
                dtcs.push(moduleReader.ReadBytes(ASCII_DTC_BYTES).toString('ascii').replace(/\0/g, ''));
            }
        }
        else
        {
            const rawCount = Math.min(DTC_COUNT, Math.floor(bodyLength / RAW_DTC_BYTES));
            for (let i = 0; i < DTC_COUNT; i++)
            {
                dtcs.push(i < rawCount
                    ? decodeJ1979Dtc(moduleReader.ReadUInt8(), moduleReader.ReadUInt8())
                    : '');
            }
        }

        return new ProtocolYObdDtcCodes(dtcs[0], dtcs[1], dtcs[2], dtcs[3], dtcs[4]);
    }
}
