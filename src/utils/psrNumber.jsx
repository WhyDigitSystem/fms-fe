// src/utils/psrNumber.js

export const PSR_STORAGE_KEYS = {
    NUMBER_FORMAT: "psrNumberFormat",
    SEPARATOR: "psrSeparator",
    SEQUENCE_LENGTH: "psrSequenceLength",
};

export const readPSRConfig = () => {
    const rawFormat = localStorage.getItem(PSR_STORAGE_KEYS.NUMBER_FORMAT) || "Branch,Finyear,Product,Sequence";
    const format = rawFormat.split(",").map((s) => s.trim()).filter(Boolean);

    const separator = localStorage.getItem(PSR_STORAGE_KEYS.SEPARATOR) ?? "-";

    const seqLenRaw = Number(localStorage.getItem(PSR_STORAGE_KEYS.SEQUENCE_LENGTH));
    const sequenceLength = Number.isFinite(seqLenRaw) && seqLenRaw > 0 ? seqLenRaw : 4;

    return { format, separator, sequenceLength };
};

export const getFinancialYear = (date = new Date()) => {
    const year = date.getFullYear();
    const month = date.getMonth(); // 0-indexed
    return month >= 3 ? year : year - 1;
};

/* ✅ Updated Product Code mapping based on your requirements */
export const getProductCode = (transportMode, bookingType) => {
    const mode = String(transportMode || "").trim().toUpperCase();
    const type = String(bookingType || "").trim().toUpperCase();

    if (mode === "SEA" && type === "EXPORT") return "SE";
    if (mode === "AIR" && type === "IMPORT") return "AI";
    if (mode === "SEA" && type === "IMPORT") return "SI";
    if (mode === "AIR" && type === "EXPORT") return "AE";
    return "";
};

export const buildPsrPreview = ({
    branchCode,
    financialYear,
    productCode,
    sequenceNumber,
}) => {
    const { format, separator, sequenceLength } = readPSRConfig();

    if (!Array.isArray(format) || format.length === 0) return "";

    // ✅ Format the sequence correctly with leading zeros (e.g., 1 -> "00001" for length 5)
    const formattedSequence = sequenceNumber != null
        ? String(sequenceNumber).padStart(sequenceLength, "0")
        : "";

    const values = {
        Branch: branchCode || "",
        Finyear: financialYear != null ? String(financialYear) : "",
        Product: productCode || "",
        Sequence: formattedSequence,
    };

    return format
        .map((key) => values[key] ?? "")
        .filter((v) => v !== "")
        .join(separator);
};