import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Check,
  FileText,
  Layers,
  Loader2,
  Package,
  Plus,
  Save,
  Settings2,
  Trash2,
  X,
  ChevronDown,
  PlayCircle,
  ListOrdered,
  Hash, // ← NEW icon for Sequence Length
} from "lucide-react";

import configAPI from "../../../api/configAPI";
import modeMasterAPI from "../../../api/modeMasterAPI";
import { serviceAPI } from "../../../api/serviceAPI";
import { productAPI } from "../../../api/productAPI";
import { companyAPI } from "../../../api/newEntry";

const ORG_ID = Number(localStorage.getItem("orgId")) || 1;
const BRANCH_ID = Number(localStorage.getItem("branchId")) || 0;

const inputClass =
  "h-[32px] w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:focus:border-blue-500";

const cellClass = `${inputClass} !h-[30px] !px-2 !text-[11px]`;

const emptyChild = () => ({
  id: null,
  mode: "",
  service: "",
  product: "",
});

const emptyHeader = () => ({
  company: "",
  active: true,
  operationalStartup: "",
  psrNoFormat: [],
  psrSeparator: "", // "" | "/" | "-"
  psrSequenceLength: 4, // ✅ NEW: default sequence length
});

const OPERATIONAL_STARTUP_OPTIONS = ["Booking-based", "Direct"];

const PSR_FORMAT_OPTIONS = ["Branch", "Finyear", "Product", "Sequence"];

// ✅ Separator options — empty string = no separator
const PSR_SEPARATOR_OPTIONS = [
  { value: "/", label: "/" },
  { value: "-", label: "-" },
  { value: "", label: "None" },
];

// ✅ Sequence length bounds
const MIN_SEQ_LENGTH = 1;
const MAX_SEQ_LENGTH = 10;

// ✅ Static sample values used only for the live preview.
// Sequence is generated dynamically from psrSequenceLength.
const PSR_SAMPLE_VALUES = {
  Branch: "BLR",
  Finyear: "2026",
  Product: "AI",
};

const buildSampleSequence = (length) => {
  const safe = Math.min(
    MAX_SEQ_LENGTH,
    Math.max(MIN_SEQ_LENGTH, Number(length) || MIN_SEQ_LENGTH),
  );
  return String(1).padStart(safe, "0"); // length=4 -> "0001"
};

/**
 * Builds the PSR No preview string from order + separator + sequence length.
 * Example: (["Branch","Finyear","Product","Sequence"], "", 4) -> "BLR2026AI0001"
 * Example: (["Branch","Finyear","Sequence"], "/", 3)       -> "BLR/2026/001"
 */
const buildPSRPreview = (order, separator, sequenceLength) => {
  if (!Array.isArray(order) || order.length === 0) return "";

  const sampleSequence = buildSampleSequence(sequenceLength);

  return order
    .map((key) =>
      key === "Sequence" ? sampleSequence : PSR_SAMPLE_VALUES[key] ?? "",
    )
    .filter(Boolean)
    .join(separator);
};

const buildPSRTemplate = (order, separator) => {
  if (!Array.isArray(order) || order.length === 0) return "";
  return order.map((key) => `{${key}}`).join(separator);
};

const getBody = (response) => response?.data ?? response;

const getOptions = (response, keys) => {
  const body = getBody(response);

  if (Array.isArray(body)) return body;

  for (const key of keys) {
    const value = body?.paramObjectsMap?.[key] ?? body?.[key];
    if (Array.isArray(value)) return value;
  }

  return [];
};

const getOptionLabel = (item, type) => {
  if (type === "mode") {
    return (
      item.modeName ??
      item.mode ??
      item.modeDescription ??
      item.description ??
      ""
    );
  }

  if (type === "service") {
    return item.serviceDescription ?? item.serviceCode ?? "";
  }

  if (type === "company") {
    return item.companyName ?? item.companyCode ?? "";
  }

  return item.productDescription ?? item.productCode ?? "";
};

const getModeValue = (item) => {
  if (typeof item?.mode === "string") return item.mode;

  if (item?.mode && typeof item.mode === "object") {
    return item.mode.modeName ?? item.mode.mode ?? item.mode.description ?? "";
  }

  return item?.modeName ?? item?.modeDescription ?? "";
};

const isActive = (item) =>
  item?.active === undefined ||
  item?.active === true ||
  item?.active === 1 ||
  item?.active === "Active";

/* -------------------- Section -------------------- */

const Section = ({ icon: Icon, title, action, children }) => (
  <section className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-800/40">
    <div className="flex min-h-[42px] items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 dark:border-gray-700/60">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Icon size={14} />
        </span>

        <h3 className="truncate text-[12px] font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>
      </div>

      {action}
    </div>

    <div className="p-3">{children}</div>
  </section>
);

/* -------------------- Field -------------------- */

const Field = ({ label, required, children, error }) => (
  <div className="min-w-0">
    {label && (
      <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-gray-300">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
    )}

    {children}

    {error && <p className="mt-1 text-[10px] text-red-500">{error}</p>}
  </div>
);

/* -------------------- Header Active Toggle -------------------- */

const ActiveToggle = ({ value, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!value)}
    aria-pressed={Boolean(value)}
    className={`flex h-8 w-20 items-center justify-center gap-1.5 rounded-md border px-2 text-[11px] font-semibold transition ${value
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
      : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-900"
      }`}
  >
    {value ? <Check size={12} /> : <X size={12} />}
    {value ? "Active" : "Inactive"}
  </button>
);

/* -------------------- Select Field -------------------- */

const SelectField = ({
  value,
  onChange,
  options,
  type,
  placeholder,
  disabled,
}) => (
  <div className="relative min-w-0 w-full">
    <select
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className={`${cellClass} appearance-none pr-7`}
    >
      <option value="">{disabled ? "Loading..." : placeholder}</option>

      {options.map((item) => {
        const label = getOptionLabel(item, type);
        const optionValue = String(item.id ?? "");

        if (!label || !optionValue) return null;

        return (
          <option key={`${type}-${optionValue}`} value={optionValue}>
            {label}
          </option>
        );
      })}
    </select>

    <ChevronDown
      size={12}
      className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500"
    />
  </div>
);

/* -------------------- Operational Startup Toggle -------------------- */

const OperationalStartupToggle = ({ value, onChange, error }) => (
  <div className="min-w-0">
    <div className="inline-flex overflow-hidden rounded-md border border-slate-300 shadow-sm dark:border-gray-700">
      {OPERATIONAL_STARTUP_OPTIONS.map((option, index) => {
        const selected = value === option;

        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(selected ? "" : option)}
            aria-pressed={selected}
            className={`flex h-8 items-center gap-1.5 px-3 text-[11px] font-semibold transition ${selected
              ? "bg-blue-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
              } ${index !== 0
                ? selected
                  ? "border-l border-blue-600"
                  : "border-l border-slate-300 dark:border-gray-700"
                : ""
              }`}
          >
            {selected && <Check size={12} />}
            {option}
          </button>
        );
      })}
    </div>

    {error && <p className="mt-1 text-[10px] text-red-500">{error}</p>}
  </div>
);

/* -------------------- PSR No Format Multi-Select -------------------- */

const PSRFormatMultiSelect = ({ value, onChange, error, disabled }) => {
  const selected = Array.isArray(value) ? value : [];

  const toggle = (option) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        {PSR_FORMAT_OPTIONS.map((option) => {
          const index = selected.indexOf(option);
          const isSelected = index !== -1;

          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              onClick={() => toggle(option)}
              aria-pressed={isSelected}
              title={
                isSelected
                  ? `${option} (position ${index + 1}) — click to remove`
                  : `Click to add ${option}`
              }
              className={`inline-flex h-8 min-w-0 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isSelected
                ? "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/10 dark:text-indigo-300"
                : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-indigo-500/10"
                }`}
            >
              {isSelected && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">
                  {index + 1}
                </span>
              )}
              <span className="truncate">{option}</span>
            </button>
          );
        })}
      </div>

      {selected.length > 0 && (
        <p className="mt-1.5 text-[10px] text-slate-500 dark:text-gray-400">
          Order:&nbsp;
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            {selected.join(" → ")}
          </span>
        </p>
      )}

      {error && <p className="mt-1 text-[10px] text-red-500">{error}</p>}
    </div>
  );
};

/* -------------------- PSR Separator Toggle -------------------- */

const PSRSeparatorToggle = ({ value, onChange, error }) => {
  return (
    <div className="min-w-0">
      <div className="inline-flex overflow-hidden rounded-md border border-slate-300 shadow-sm dark:border-gray-700">
        {PSR_SEPARATOR_OPTIONS.map((option, index) => {
          const selected = value === option.value;

          return (
            <button
              key={`sep-${option.value || "none"}`}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={selected}
              title={
                option.value === ""
                  ? "No separator"
                  : `Use "${option.value}" between segments`
              }
              className={`flex h-8 min-w-[42px] items-center justify-center gap-1.5 px-3 text-[11px] font-semibold transition ${selected
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                } ${index !== 0
                  ? selected
                    ? "border-l border-indigo-600"
                    : "border-l border-slate-300 dark:border-gray-700"
                  : ""
                }`}
            >
              {selected && <Check size={12} />}
              {option.value === "" ? "None" : option.label}
            </button>
          );
        })}
      </div>

      {error && <p className="mt-1 text-[10px] text-red-500">{error}</p>}
    </div>
  );
};

/* -------------------- NEW: Sequence Length Input -------------------- */

const SequenceLengthInput = ({ value, onChange, error }) => {
  const clamped = Math.min(
    MAX_SEQ_LENGTH,
    Math.max(MIN_SEQ_LENGTH, Number(value) || MIN_SEQ_LENGTH),
  );

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <div className="relative w-24">
          <Hash
            size={12}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="number"
            min={MIN_SEQ_LENGTH}
            max={MAX_SEQ_LENGTH}
            step={1}
            value={value ?? ""}
            onChange={(event) => {
              const raw = event.target.value;
              // Allow empty while typing; clamp on blur to avoid jitter
              onChange(raw === "" ? "" : Number(raw));
            }}
            onBlur={(event) => {
              const raw = Number(event.target.value);
              if (!Number.isFinite(raw) || raw < MIN_SEQ_LENGTH) {
                onChange(MIN_SEQ_LENGTH);
              } else if (raw > MAX_SEQ_LENGTH) {
                onChange(MAX_SEQ_LENGTH);
              }
            }}
            className={`${cellClass} pl-7 text-center font-mono`}
          />
        </div>

        <span className="text-[10px] text-slate-500 dark:text-gray-400">
          digits · sample{" "}
          <span className="font-mono font-semibold text-slate-700 dark:text-gray-200">
            {buildSampleSequence(clamped)}
          </span>
        </span>
      </div>

      {error && <p className="mt-1 text-[10px] text-red-500">{error}</p>}
    </div>
  );
};

/* -------------------- PSR Preview Panel -------------------- */

const PSRPreviewPanel = ({ order, separator, sequenceLength }) => {
  const preview = buildPSRPreview(order, separator, sequenceLength);
  const template = buildPSRTemplate(order, separator);

  return (
    <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-gray-400">
            Preview
          </p>

          <p className="mt-0.5 break-all font-mono text-[13px] font-semibold text-slate-900 dark:text-white">
            {preview || (
              <span className="font-sans font-normal italic text-slate-400">
                Select at least one format option
              </span>
            )}
          </p>
        </div>

        {preview && (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            Sample
          </span>
        )}
      </div>

      {template && (
        <p className="mt-1 break-all text-[10px] text-slate-500 dark:text-gray-400">
          Template:&nbsp;
          <span className="font-mono">{template}</span>
        </p>
      )}
    </div>
  );
};

/* -------------------- Multi-Select Mode Buttons -------------------- */

const ModeOptionButtons = ({ selectedModes, options, onToggle, disabled }) => (
  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
    {options.map((item) => {
      const label = getOptionLabel(item, "mode");
      if (!label) return null;

      const selected = selectedModes.some((mode) => mode.mode === label);

      return (
        <button
          key={`mode-${item.id ?? label}`}
          type="button"
          disabled={disabled}
          onClick={() => onToggle(item)}
          aria-pressed={selected}
          title={label}
          className={`inline-flex h-8 max-w-full min-w-0 items-center rounded-md border px-2 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${selected
            ? "border-green-300 bg-green-50 text-green-700 dark:border-green-500/50 dark:bg-green-500/10 dark:text-green-400"
            : "border-slate-200 bg-white text-slate-600 hover:border-green-300 hover:bg-green-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            }`}
        >
          <span className="truncate">{label}</span>
        </button>
      );
    })}

    {options.length === 0 && (
      <p className="text-[10px] text-slate-400">
        {disabled ? "Loading modes..." : "No modes available"}
      </p>
    )}

    {selectedModes.length > 0 && (
      <span className="ml-1 text-[10px] text-slate-500 dark:text-gray-400">
        {selectedModes.length} selected
      </span>
    )}
  </div>
);

/* -------------------- Add Button -------------------- */

const AddButton = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 text-[10px] font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
  >
    <Plus size={12} />
    Add
  </button>
);

/* -------------------- Trash Button -------------------- */

const RemoveButton = ({ onClick, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title="Remove row"
    aria-label="Remove row"
    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-all duration-150 hover:border-red-500 hover:bg-red-600 hover:text-white active:border-red-700 active:bg-red-700 active:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-red-500 dark:hover:bg-red-600 dark:hover:text-white dark:disabled:hover:border-gray-700 dark:disabled:hover:bg-gray-900"
  >
    <Trash2 size={12} />
  </button>
);

/* -------------------- Child Sections -------------------- */

const ConfigChildTable = ({
  title,
  type,
  rows,
  selectedModes,
  modeOptions,
  itemOptions,
  optionsLoading,
  onChange,
  onToggleMode,
  onAdd,
  onRemove,
  error,
}) => {
  const Icon =
    type === "mode" ? Layers : type === "service" ? Settings2 : Package;

  const showMode = type === "mode";

  const isLoading =
    type === "mode"
      ? optionsLoading.modes
      : type === "service"
        ? optionsLoading.services
        : optionsLoading.products;

  const getAvailableOptions = (currentIndex) => {
    const selectedIds = rows
      .filter((_, index) => index !== currentIndex)
      .map((row) => String(row[type] ?? ""))
      .filter(Boolean);

    return itemOptions.filter((item) => !selectedIds.includes(String(item.id)));
  };

  return (
    <Section
      icon={Icon}
      title={title}
      action={!showMode ? <AddButton onClick={onAdd} /> : null}
    >
      {showMode ? (
        <div className="space-y-2">
          <ModeOptionButtons
            selectedModes={selectedModes}
            options={modeOptions}
            onToggle={onToggleMode}
            disabled={isLoading}
          />
          {error && <p className="text-[10px] text-red-500">{error}</p>}
        </div>
      ) : (
        <div className="space-y-1.5">
          {rows.map((row, index) => (
            <div
              key={`${type}-${row.id ?? "new"}-${index}`}
              className="flex min-w-0 items-center gap-1.5"
            >
              <div className="min-w-0 flex-1">
                <SelectField
                  value={row[type]}
                  onChange={(value) => onChange(index, type, value)}
                  options={getAvailableOptions(index)}
                  type={type}
                  placeholder={`Select ${type === "service" ? "Service" : "Product"
                    }`}
                  disabled={isLoading}
                />
              </div>

              <RemoveButton
                onClick={() => onRemove(index)}
                disabled={rows.length <= 1}
              />
            </div>
          ))}

          {error && <p className="text-[10px] text-red-500">{error}</p>}
        </div>
      )}
    </Section>
  );
};

/* -------------------- Helpers -------------------- */

const normalizeRows = (rows, type, options = []) => {
  if (!Array.isArray(rows)) return [];

  return rows.map((item) => {
    const description = getModeValue(item).trim();

    const relation =
      item?.[type] && typeof item[type] === "object" ? item[type] : null;

    const explicitId =
      relation?.id ??
      (typeof item?.[type] === "number" || typeof item[type] === "string"
        ? item[type]
        : null) ??
      item?.[`${type}Id`] ??
      item?.[`${type}MasterId`] ??
      "";

    // ✅ Try label match first, then code match
    const matchedOption = options.find((option) => {
      const label = String(getOptionLabel(option, type))
        .trim()
        .toLowerCase();
      const code = String(
        option.serviceCode ?? option.productCode ?? option.modeCode ?? "",
      )
        .trim()
        .toLowerCase();
      const target = description.toLowerCase();
      return label === target || (code && code === target);
    });

    const selectedId = explicitId || matchedOption?.id || "";

    return {
      id: item.id ?? null,
      mode: description,
      service: type === "service" ? String(selectedId) : "",
      product: type === "product" ? String(selectedId) : "",
    };
  });
};

/* -------------------- Main Form -------------------- */

const ConfigForm = ({ onBack, onSave, data }) => {
  const orgId = ORG_ID;
  const branchId = BRANCH_ID;
  const editId = data?.id;
  const isEditMode = Boolean(editId);

  const [header, setHeader] = useState(emptyHeader);

  const [modes, setModes] = useState([]);
  const [services, setServices] = useState([emptyChild()]);
  const [products, setProducts] = useState([emptyChild()]);

  const [modeOptions, setModeOptions] = useState([]);
  const [serviceOptions, setServiceOptions] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [companyOptions, setCompanyOptions] = useState([]);

  const [optionsLoading, setOptionsLoading] = useState({
    modes: true,
    services: true,
    products: true,
    companies: true,
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loadedConfig, setLoadedConfig] = useState(null);

  // ✅ Track if separator was explicitly chosen
  const [separatorTouched, setSeparatorTouched] = useState(false);

  // ✅ Whether the Sequence Length field should be shown
  const showSequenceLength = useMemo(
    () =>
      Array.isArray(header.psrNoFormat) &&
      header.psrNoFormat.includes("Sequence"),
    [header.psrNoFormat],
  );

  /* Load dropdown options */

  useEffect(() => {
    let cancelled = false;

    const tasks = [
      {
        key: "modes",
        request: () => modeMasterAPI.getAll(orgId),
        keys: ["modeMasterVO", "modeResponseVO"],
        setter: setModeOptions,
      },
      {
        key: "services",
        request: () => serviceAPI.getAll(orgId),
        keys: ["serviceResponseVO"],
        setter: setServiceOptions,
      },
      {
        key: "products",
        request: () => productAPI.getAll(orgId),
        keys: ["productResponseVO"],
        setter: setProductOptions,
      },
      {
        key: "companies",
        request: () => companyAPI.getAllCompanies(orgId),
        keys: ["companyVO"],
        setter: setCompanyOptions,
      },
    ];

    const loadOptions = async () => {
      await Promise.all(
        tasks.map(async (task) => {
          try {
            const response = await task.request();
            if (cancelled) return;
            task.setter(getOptions(response, task.keys).filter(isActive));
          } catch (err) {
            console.error(`Failed to load ${task.key}:`, err);
            if (!cancelled) {
              task.setter([]);
              setError(`Failed to load ${task.key} dropdown options.`);
            }
          } finally {
            if (!cancelled) {
              setOptionsLoading((previous) => ({
                ...previous,
                [task.key]: false,
              }));
            }
          }
        }),
      );
    };

    loadOptions();

    return () => {
      cancelled = true;
    };
  }, [orgId, branchId]);

  /* Load configuration for edit */

  useEffect(() => {
    let cancelled = false;

    const loadConfig = async () => {
      if (!editId) {
        setLoadedConfig(null);
        setHeader(emptyHeader());
        setModes([]);
        setServices([emptyChild()]);
        setProducts([emptyChild()]);
        setErrors({});
        setError("");
        setLoading(false);
        setSeparatorTouched(false);
        return;
      }

      setLoading(true);
      setError("");
      setLoadedConfig(null);

      try {
        const response = await configAPI.getById(editId);
        if (cancelled) return;

        // 🔍 Debug — remove once it works
        console.log("[ConfigForm] getById raw response:", response);

        // Walk every plausible wrapper to find the config object.
        // Handles: paramObjectsMap.configResponseVO (array or object),
        // configVO, bare array, response.data nesting, etc.
        const findConfigRecord = (input) => {
          if (!input) return null;

          // If it's already the config object (has id + a format field)
          if (
            !Array.isArray(input) &&
            typeof input === "object" &&
            input.id != null &&
            (input.psrNumberFormat !== undefined ||
              input.operationalStartup !== undefined ||
              input.company !== undefined)
          ) {
            return input;
          }

          // If it's an array, dig into the first element
          if (Array.isArray(input)) {
            for (const item of input) {
              const found = findConfigRecord(item);
              if (found) return found;
            }
            return null;
          }

          // Otherwise recurse into common containers
          const candidates = [
            input.data,
            input.paramObjectsMap,
            input.paramObjectsMap?.configResponseVO,
            input.paramObjectsMap?.configVO,
            input.paramObjectsMap?.configList,
            input.data?.paramObjectsMap,
            input.data?.paramObjectsMap?.configResponseVO,
            input.data?.paramObjectsMap?.configVO,
            input.data?.paramObjectsMap?.configList,
            input.configResponseVO,
            input.configVO,
          ];

          for (const candidate of candidates) {
            const found = findConfigRecord(candidate);
            if (found) return found;
          }

          return null;
        };

        const body = response?.data ?? response;
        const actualRecord = findConfigRecord(body);

        if (!actualRecord) {
          // Extra debug — show what was actually inside
          console.error(
            "[ConfigForm] Could not locate config record. Body was:",
            body,
          );
          throw new Error(
            "Configuration record not found. Check console for the raw response shape.",
          );
        }

        // ---- company ----
        const rawCompany = actualRecord.company;
        const companyValue =
          rawCompany && typeof rawCompany === "object"
            ? String(rawCompany.id ?? "")
            : String(rawCompany ?? "");

        // ---- psrNumberFormat (API) → psrNoFormat (state) ----
        let psrFormatValue = actualRecord.psrNumberFormat ?? [];
        if (typeof psrFormatValue === "string") {
          psrFormatValue = psrFormatValue
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        }
        if (!Array.isArray(psrFormatValue)) psrFormatValue = [];

        // ---- separator (API) → psrSeparator (state) ----
        const rawSep = actualRecord.separator;
        const sepValue =
          rawSep === null || rawSep === undefined ? "" : String(rawSep);

        // ---- sequenceLength (API) → psrSequenceLength (state) ----
        const rawSeqLen = Number(actualRecord.sequenceLength);
        const seqLenValue =
          Number.isFinite(rawSeqLen) && rawSeqLen >= MIN_SEQ_LENGTH
            ? Math.min(MAX_SEQ_LENGTH, rawSeqLen)
            : 4;

        setHeader({
          company: companyValue,
          active: isActive(actualRecord),
          operationalStartup: actualRecord.operationalStartup ?? "",
          psrNoFormat: psrFormatValue,
          psrSeparator: sepValue,
          psrSequenceLength: seqLenValue,
        });

        setSeparatorTouched(rawSep !== null && rawSep !== undefined);
        setLoadedConfig(actualRecord);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.paramObjectsMap?.errorMessage ??
            err.response?.data?.paramObjectsMap?.message ??
            err.message ??
            "Failed to load configuration.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadConfig();

    return () => {
      cancelled = true;
    };
  }, [editId]);

  /* Restore child selections */

  useEffect(() => {
    if (!loadedConfig) return;

    const loadedModes = normalizeRows(
      loadedConfig.configModes,
      "mode",
      modeOptions,
    );

    setModes(
      loadedModes.map((row) => ({
        id: row.id,
        mode: row.mode,
      })),
    );

    const loadedServices = normalizeRows(
      loadedConfig.configServices,
      "service",
      serviceOptions,
    );
    setServices(loadedServices.length ? loadedServices : [emptyChild()]);

    const loadedProducts = normalizeRows(
      loadedConfig.configProducts,
      "product",
      productOptions,
    );
    setProducts(loadedProducts.length ? loadedProducts : [emptyChild()]);
  }, [loadedConfig, modeOptions, serviceOptions, productOptions]);

  /* Toggle multiple modes */

  const toggleMode = (item) => {
    const label = getOptionLabel(item, "mode");
    if (!label) return;

    setModes((previous) => {
      const existing = previous.find((row) => row.mode === label);
      if (existing) return previous.filter((row) => row.mode !== label);
      return [...previous, { id: null, mode: label }];
    });

    setErrors((previous) => ({ ...previous, mode: "" }));
    setError("");
  };

  const updateChild = (setter, index, key, value) => {
    setter((previous) =>
      previous.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );

    setErrors((previous) => ({
      ...previous,
      service: "",
      product: "",
    }));

    setError("");
  };

  const addChild = (setter) => {
    setter((previous) => [...previous, emptyChild()]);
  };

  const removeChild = (setter, index) => {
    setter((previous) =>
      previous.length <= 1 ? previous : previous.filter((_, i) => i !== index),
    );
    setErrors({});
  };

  const validateRows = (rows, type, nextErrors) => {
    const label =
      type === "mode" ? "Mode" : type === "service" ? "Service" : "Product";

    if (rows.length === 0) {
      nextErrors[type] = `Select at least one ${label.toLowerCase()}.`;
      return;
    }

    if (
      rows.some((row) =>
        type === "mode" ? !String(row.mode ?? "").trim() : !row[type],
      )
    ) {
      nextErrors[type] = `Select all required ${label.toLowerCase()} fields.`;
      return;
    }

    const values = rows.map((row) => (type === "mode" ? row.mode : row[type]));
    if (new Set(values).size !== values.length) {
      nextErrors[type] =
        `Duplicate ${label.toLowerCase()} entries are not allowed.`;
    }
  };

  /* Save configuration */

  const handleSave = async (event) => {
    event.preventDefault();

    const nextErrors = {};

    if (!header.company) {
      nextErrors.company = "Please select a company.";
    }

    if (!header.operationalStartup) {
      nextErrors.operationalStartup = "Select an operational startup option.";
    }

    if (!Array.isArray(header.psrNoFormat) || header.psrNoFormat.length === 0) {
      nextErrors.psrNoFormat = "Select at least one PSR No Format option.";
    }

    if (!separatorTouched) {
      nextErrors.psrSeparator = "Choose a separator (or select 'None').";
    }

    if (
      Array.isArray(header.psrNoFormat) &&
      header.psrNoFormat.includes("Sequence")
    ) {
      const len = Number(header.psrSequenceLength);
      if (
        !Number.isFinite(len) ||
        len < MIN_SEQ_LENGTH ||
        len > MAX_SEQ_LENGTH ||
        !Number.isInteger(len)
      ) {
        nextErrors.psrSequenceLength = `Sequence length must be a whole number between ${MIN_SEQ_LENGTH} and ${MAX_SEQ_LENGTH}.`;
      }
    }

    validateRows(modes, "mode", nextErrors);
    validateRows(services, "service", nextErrors);
    validateRows(products, "product", nextErrors);

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setError("");

    try {
      const userName = localStorage.getItem("userName") || "SYSTEM";

      const commonChildFields = (row) => ({
        ...(row.id ? { id: Number(row.id) } : {}),
        ...(isEditMode ? { configId: Number(editId) } : {}),
        active: true,
      });

      const selectedService = (serviceId) =>
        serviceOptions.find((item) => String(item.id) === String(serviceId));

      const selectedProduct = (productId) =>
        productOptions.find((item) => String(item.id) === String(productId));

      // ✅ Matches the target API contract
      const payload = {
        ...(isEditMode ? { id: Number(editId) } : {}),
        orgId,
        company: Number(header.company),
        active: Boolean(header.active),
        operationalStartup: header.operationalStartup,

        // Array -> comma-separated string (e.g. "Branch,Finyear,Product,Sequence")
        psrNumberFormat: Array.isArray(header.psrNoFormat)
          ? header.psrNoFormat.join(",")
          : String(header.psrNoFormat ?? ""),

        separator: header.psrSeparator ?? "",

        sequenceLength:
          Array.isArray(header.psrNoFormat) &&
            header.psrNoFormat.includes("Sequence")
            ? String(header.psrSequenceLength)
            : "",

        createdBy: data?.createdBy || userName,
        cancelRemarks: data?.cancelRemarks ?? "",

        configModes: modes.map((row) => ({
          ...commonChildFields(row),
          mode: row.mode,
        })),

        configServices: services.map((row) => {
          const service = selectedService(row.service);
          return {
            ...commonChildFields(row),
            service: service?.id ?? Number(row.service),
            mode: service?.serviceDescription ?? "",
          };
        }),

        configProducts: products.map((row) => {
          const product = selectedProduct(row.product);
          return {
            ...commonChildFields(row),
            product: product?.id ?? Number(row.product),
            mode: product?.productDescription ?? "",
          };
        }),
      };

      console.log("Configuration save payload:", payload);

      const response = await configAPI.save(payload);
      const result = getBody(response);

      if (result?.status === true || result?.statusFlag === "Ok") {
        const savedRecord =
          result?.paramObjectsMap?.configResponseVO ??
          result?.paramObjectsMap?.configVO ??
          result?.data ??
          payload;

        await onSave?.(savedRecord);
        onBack?.();
      } else {
        setError(
          result?.paramObjectsMap?.errorMessage ??
          result?.paramObjectsMap?.message ??
          result?.message ??
          "Failed to save configuration.",
        );
      }
    } catch (err) {
      console.error("Configuration save failed:", err);

      setError(
        err.response?.data?.paramObjectsMap?.errorMessage ??
        err.response?.data?.paramObjectsMap?.message ??
        err.message ??
        "Failed to save configuration.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 size={17} className="animate-spin" />
        Loading configuration...
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-gray-900">
      <div className="w-full px-3 pb-2 pt-3 sm:px-4 lg:px-5">
        {/* Page header */}

        <div className="mb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            disabled={saving}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            title="Back"
          >
            <ArrowLeft size={15} />
          </button>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
            <FileText size={15} />
          </div>

          <h1 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            {isEditMode ? "Edit Configuration" : "Create Configuration"}
          </h1>
        </div>

        {error && (
          <div className="mb-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-2.5">
          {/* First row: Company + Modes */}

          <div className="grid grid-cols-1 items-stretch gap-2.5 md:grid-cols-2">
            <Section icon={Building2} title="Company">
              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,380px)_100px]">
                <Field required error={errors.company}>
                  <SelectField
                    value={header.company}
                    onChange={(value) => {
                      setHeader((previous) => ({
                        ...previous,
                        company: value,
                      }));

                      setErrors((previous) => ({
                        ...previous,
                        company: "",
                      }));
                    }}
                    options={companyOptions}
                    type="company"
                    placeholder={
                      optionsLoading.companies ? "Loading..." : "Select company"
                    }
                    disabled={optionsLoading.companies}
                  />
                </Field>

                <ActiveToggle
                  value={header.active}
                  onChange={(value) =>
                    setHeader((previous) => ({
                      ...previous,
                      active: value,
                    }))
                  }
                />
              </div>
            </Section>

            <ConfigChildTable
              title="Modes"
              type="mode"
              rows={[]}
              selectedModes={modes}
              modeOptions={modeOptions}
              itemOptions={[]}
              optionsLoading={optionsLoading}
              error={errors.mode}
              onToggleMode={toggleMode}
              onChange={() => { }}
              onAdd={() => { }}
              onRemove={() => { }}
            />
          </div>

          {/* Second row: Services + Products */}

          <div className="grid grid-cols-1 items-start gap-2.5 md:grid-cols-2">
            <ConfigChildTable
              title="Services"
              type="service"
              rows={services}
              selectedModes={[]}
              modeOptions={[]}
              itemOptions={serviceOptions}
              optionsLoading={optionsLoading}
              error={errors.service}
              onChange={(index, key, value) =>
                updateChild(setServices, index, key, value)
              }
              onAdd={() => addChild(setServices)}
              onRemove={(index) => removeChild(setServices, index)}
            />

            <ConfigChildTable
              title="Products"
              type="product"
              rows={products}
              selectedModes={[]}
              modeOptions={[]}
              itemOptions={productOptions}
              optionsLoading={optionsLoading}
              error={errors.product}
              onChange={(index, key, value) =>
                updateChild(setProducts, index, key, value)
              }
              onAdd={() => addChild(setProducts)}
              onRemove={(index) => removeChild(setProducts, index)}
            />
          </div>

          {/* ✅ Third row: Operational Startup + PSR No Format */}

          <div className="grid grid-cols-1 items-start gap-2.5 md:grid-cols-2">
            <Section icon={PlayCircle} title="Operational Startup">
              <Field
                label="Operational Startup"
                required
                error={errors.operationalStartup}
              >
                <OperationalStartupToggle
                  value={header.operationalStartup}
                  error={errors.operationalStartup}
                  onChange={(value) => {
                    setHeader((previous) => ({
                      ...previous,
                      operationalStartup: value,
                    }));

                    setErrors((previous) => ({
                      ...previous,
                      operationalStartup: "",
                    }));
                  }}
                />
              </Field>
            </Section>

            <Section icon={ListOrdered} title="PSR No Format">
              <div className="space-y-3">
                <Field
                  label="PSR No Format"
                  required
                  error={errors.psrNoFormat}
                >
                  <PSRFormatMultiSelect
                    value={header.psrNoFormat}
                    onChange={(value) => {
                      setHeader((previous) => ({
                        ...previous,
                        psrNoFormat: value,
                      }));

                      setErrors((previous) => ({
                        ...previous,
                        psrNoFormat: "",
                        // clear sequence error if Sequence was removed
                        psrSequenceLength: value.includes("Sequence")
                          ? previous.psrSequenceLength
                          : "",
                      }));
                    }}
                    error={errors.psrNoFormat}
                  />
                </Field>

                <Field
                  label="Separator"
                  required
                  error={errors.psrSeparator}
                >
                  <PSRSeparatorToggle
                    value={header.psrSeparator}
                    onChange={(value) => {
                      setSeparatorTouched(true);
                      setHeader((previous) => ({
                        ...previous,
                        psrSeparator: value,
                      }));
                      setErrors((previous) => ({
                        ...previous,
                        psrSeparator: "",
                      }));
                    }}
                    error={errors.psrSeparator}
                  />
                </Field>

                {/* ✅ Sequence Length — only shown when Sequence is in the format */}
                {showSequenceLength && (
                  <Field
                    label="Sequence Length"
                    required
                    error={errors.psrSequenceLength}
                  >
                    <SequenceLengthInput
                      value={header.psrSequenceLength}
                      onChange={(value) => {
                        setHeader((previous) => ({
                          ...previous,
                          psrSequenceLength: value,
                        }));
                        setErrors((previous) => ({
                          ...previous,
                          psrSequenceLength: "",
                        }));
                      }}
                      error={errors.psrSequenceLength}
                    />
                  </Field>
                )}

                {/* ✅ Live preview: BLR2026SO0001 etc. */}
                <PSRPreviewPanel
                  order={header.psrNoFormat}
                  separator={header.psrSeparator}
                  sequenceLength={header.psrSequenceLength}
                />
              </div>
            </Section>
          </div>

          {/* Actions */}

          <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 py-2 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-900">
            <button
              type="button"
              onClick={onBack}
              disabled={saving}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
              <X size={12} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-[11px] font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Save size={12} />
              )}

              {saving ? "Saving..." : isEditMode ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ConfigForm;