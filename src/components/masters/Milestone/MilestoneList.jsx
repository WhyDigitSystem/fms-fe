import React, { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    ChevronDown,
    Search,
    Plus,
    Layers,
    CheckCircle2,
    XCircle,
    X,
    Clock3,
} from "lucide-react";
import milestoneApi from "../../../api/milestoneApi";
import workflowApi from "../../../api/workflowApi";

const controlClass =
    "h-[32px] rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:placeholder:text-gray-500 dark:focus:border-blue-500 dark:focus:ring-blue-900/40 dark:[color-scheme:dark]";

const statusStyles = {
    Active:
        "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20",
    Inactive:
        "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20",
};

const statusDots = {
    Active: "bg-emerald-500",
    Inactive: "bg-rose-500",
};

const SelectBox = ({ value, onChange, options, label, className = "" }) => (
    <div className={`relative ${className}`}>
        <select
            value={value}
            onChange={onChange}
            aria-label={label}
            className={`${controlClass} w-full appearance-none pr-8`}
        >
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
        <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500"
        />
    </div>
);

const MilestoneList = ({
    onAdd,
    onEdit,
    onAddWorkflow,
    onEditWorkflow,
    onBack,
    refreshTrigger,
}) => {
    const [activeTab, setActiveTab] = useState("milestones");
    const [itemData, setItemData] = useState([]);
    const [workflowData, setWorkflowData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [workflowLoading, setWorkflowLoading] = useState(false);
    const [error, setError] = useState(null);

    const [search, setSearch] = useState("");
    const [stageFilter, setStageFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");

    const [viewWorkflow, setViewWorkflow] = useState(null);

    const loadItems = async () => {
        try {
            setLoading(true);
            setError(null);
            const orgId = localStorage.getItem("orgId");
            const data = await milestoneApi.getAllMilestones(orgId);
            setItemData(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setError("Failed to load Milestones. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const loadWorkflows = async () => {
        try {
            setWorkflowLoading(true);
            const orgId = localStorage.getItem("orgId");
            const data = await workflowApi.getAllWorkflows(orgId);
            setWorkflowData(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Failed to load workflows:", err);
        } finally {
            setWorkflowLoading(false);
        }
    };

    // Load milestones initially and whenever refreshTrigger changes
    useEffect(() => {
        loadItems();
    }, [refreshTrigger]);

    // Load workflows only when Workflow Configuration tab is selected
    useEffect(() => {
        if (activeTab === "workflows") {
            loadWorkflows();
        }
    }, [activeTab, refreshTrigger]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        return itemData.filter((item) => {
            const matchesSearch = [item.milestoneCode, item.milestoneName].some((val) =>
                String(val || "").toLowerCase().includes(term)
            );
            const matchesStage = stageFilter === "all" || item.stage === stageFilter;

            const isActive = item.active === true || item.active === "Active";
            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" && isActive) ||
                (statusFilter === "inactive" && !isActive);

            return matchesSearch && matchesStage && matchesStatus;
        });
    }, [itemData, search, stageFilter, statusFilter]);

    const stats = [
        { label: "Total milestones", value: itemData.length, icon: Layers, color: "text-blue-600 bg-blue-50 dark:bg-blue-500/10 dark:text-blue-400" },
        { label: "Active", value: itemData.filter(r => r.active === true || r.active === "Active").length, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400" },
        { label: "Inactive", value: itemData.filter(r => r.active !== true && r.active !== "Active").length, icon: XCircle, color: "text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400" },
    ];

    const getWorkflowMilestones = (workflow) => {
        return (workflow?.workflowMilestones || [])
            .slice()
            .sort(
                (a, b) =>
                    Number(a.sequenceNo ?? a.seq ?? 0) -
                    Number(b.sequenceNo ?? b.seq ?? 0)
            );
    };

    const getMilestoneName = (item) => {
        const milestone =
            item?.milestone && typeof item.milestone === "object"
                ? item.milestone
                : null;

        return (
            milestone?.milestoneName ||
            item?.milestoneName ||
            (item?.milestone != null && typeof item.milestone !== "object"
                ? `Milestone ${item.milestone}`
                : "Unnamed milestone")
        );
    };

    const getMilestoneStatus = (item) => {
        const status = String(
            item?.status ?? item?.milestoneStatus ?? ""
        ).toLowerCase();

        if (
            item?.completed === true ||
            ["completed", "complete", "done"].includes(status)
        ) {
            return "completed";
        }

        if (
            item?.current === true ||
            ["in progress", "inprogress", "current"].includes(status)
        ) {
            return "current";
        }

        return "upcoming";
    };

    const formatMilestoneDate = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return String(date);
        }

        return parsedDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div className="min-h-screen w-full bg-slate-50 dark:bg-gray-900">
            <div className="w-full space-y-4 p-3 sm:p-4 lg:px-5 lg:py-3">

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onBack}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-800/40 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                            <ArrowLeft size={15} />
                        </button>
                        <div>
                            <div className="text-[10px] text-slate-500 mb-0.5 dark:text-gray-400">
                                Masters / Operational Masters / Milestone Master
                            </div>
                            <h1 className="text-xl font-bold leading-tight text-slate-900 dark:text-white">
                                Milestone Master
                            </h1>
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-gray-400">
                                Configure shipment lifecycle milestones and operational workflows.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={activeTab === "milestones" ? onAdd : onAddWorkflow}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                        <Plus size={14} />
                        {activeTab === "milestones" ? "Add Milestone" : "Create Workflow"}
                    </button>
                </div>

                <div className="flex border-b border-slate-200 dark:border-gray-700">
                    <button
                        onClick={() => setActiveTab("milestones")}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "milestones"
                            ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
                            : "border-transparent text-slate-500 hover:text-slate-700 dark:text-gray-400 dark:hover:text-gray-200"
                            }`}
                    >
                        Milestone Master
                    </button>
                    <button
                        onClick={() => setActiveTab("workflows")}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "workflows"
                            ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
                            : "border-transparent text-slate-500 hover:text-slate-700 dark:text-gray-400 dark:hover:text-gray-200"
                            }`}
                    >
                        Workflow Configuration
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {stats.map(({ label, value, icon: Icon, color }) => (
                        <div key={label} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/40">
                            <div>
                                <p className="text-[11px] font-medium text-slate-500 dark:text-gray-400">{label}</p>
                                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{value}</p>
                            </div>
                            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${color}`}>
                                <Icon size={20} />
                            </div>
                        </div>
                    ))}
                </div>

                {activeTab === "milestones" ? (
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-800/40">
                        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 dark:border-gray-700/60 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative min-w-0 sm:w-64">
                                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500" />
                                    <input
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search code or name..."
                                        className={`${controlClass} w-full pl-8`}
                                    />
                                </div>
                                <SelectBox
                                    value={stageFilter}
                                    onChange={(e) => setStageFilter(e.target.value)}
                                    className="w-36"
                                    options={[
                                        { value: "all", label: "All stages" },
                                        { value: "Booking", label: "Booking" },
                                        { value: "Documentation", label: "Documentation" },
                                        { value: "Arrival", label: "Arrival" },
                                    ]}
                                />
                                <SelectBox
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-36"
                                    options={[
                                        { value: "all", label: "All statuses" },
                                        { value: "active", label: "Active" },
                                        { value: "inactive", label: "Inactive" },
                                    ]}
                                />
                                <button
                                    onClick={() => { setSearch(""); setStageFilter("all"); setStatusFilter("all"); }}
                                    className="h-[32px] rounded-md border border-slate-300 px-3 text-[12px] text-slate-600 hover:bg-slate-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left text-[12px]">
                                <thead>
                                    <tr className="bg-slate-50 text-[11px] text-slate-500 dark:bg-gray-900/60 dark:text-gray-400 border-b dark:border-gray-700/60">
                                        <th className="px-3 py-3 font-semibold w-24">Code</th>
                                        <th className="px-3 py-3 font-semibold">Milestone Name</th>
                                        <th className="px-3 py-3 font-semibold">Stage</th>
                                        <th className="px-3 py-3 font-semibold">Description</th>
                                        <th className="px-3 py-3 font-semibold">Status</th>
                                        <th className="px-3 py-3 font-semibold text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-gray-700/50">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                                                Loading milestones...
                                            </td>
                                        </tr>
                                    ) : filtered.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                                                No milestones found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map((item) => {
                                            const isActive = item.active === true || item.active === "Active";
                                            const statusText = isActive ? "Active" : "Inactive";

                                            return (
                                                <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-gray-800/60">
                                                    <td className="px-3 py-3 font-bold text-slate-800 dark:text-gray-200">{item.milestoneCode}</td>
                                                    <td className="px-3 py-3 text-slate-700 dark:text-gray-300">{item.milestoneName}</td>
                                                    <td className="px-3 py-3 text-slate-600 dark:text-gray-400">{item.stage}</td>
                                                    <td className="px-3 py-3 text-slate-500 dark:text-gray-400">{item.description || "—"}</td>
                                                    <td className="px-3 py-3">
                                                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${statusStyles[statusText]}`}>
                                                            <span className={`h-1.5 w-1.5 rounded-full ${statusDots[statusText]}`} />
                                                            {statusText}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <div className="flex justify-center gap-1.5">
                                                            <button onClick={() => onEdit(item)} className="rounded px-2.5 py-1 text-[11px] font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Edit</button>
                                                            <button className="rounded px-2.5 py-1 text-[11px] font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Copy</button>
                                                            <button className="rounded px-2.5 py-1 text-[11px] font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Deactivate</button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-gray-700/60 dark:bg-gray-800/40">
                        <div className="p-4 border-b border-slate-100 dark:border-gray-700/60">
                            <h2 className="text-base font-bold text-slate-800 dark:text-white">Shipment workflows</h2>
                            <p className="text-[11px] text-slate-500 dark:text-gray-400">Reusable sequences by mode, product and service.</p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left text-[12px]">
                                <thead>
                                    <tr className="bg-slate-50 text-[11px] text-slate-500 border-b dark:bg-gray-900/60 dark:text-gray-400 dark:border-gray-700/60">
                                        <th className="px-3 py-3 font-semibold w-20">Code</th>
                                        <th className="px-3 py-3 font-semibold">Workflow</th>
                                        <th className="px-3 py-3 font-semibold">Mode</th>
                                        <th className="px-3 py-3 font-semibold">Product</th>
                                        <th className="px-3 py-3 font-semibold">Service</th>
                                        <th className="px-3 py-3 font-semibold text-center">Milestones</th>
                                        <th className="px-3 py-3 font-semibold text-center">Mandatory</th>
                                        <th className="px-3 py-3 font-semibold">Status</th>
                                        <th className="px-3 py-3 font-semibold text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-gray-700/50">
                                    {workflowLoading ? (
                                        <tr>
                                            <td colSpan={9} className="px-3 py-8 text-center text-slate-500">
                                                Loading workflows...
                                            </td>
                                        </tr>
                                    ) : workflowData.length === 0 ? (
                                        <tr>
                                            <td colSpan={9} className="px-3 py-8 text-center text-slate-500">
                                                No workflows found. Click "Create Workflow" to add one.
                                            </td>
                                        </tr>
                                    ) : (
                                        workflowData.map((item) => {
                                            const milestoneCount = item.workflowMilestones?.length || 0;
                                            const mandatoryCount =
                                                item.workflowMilestones?.filter((wm) => wm.mandatory).length || 0;
                                            const isActive =
                                                item.active === true || item.active === "Active";
                                            const statusText = isActive ? "Active" : "Inactive";

                                            return (
                                                <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-gray-800/60">
                                                    <td className="px-3 py-3 text-slate-600 dark:text-gray-400">{item.workflowCode}</td>
                                                    <td className="px-3 py-3 font-bold text-slate-800 dark:text-gray-200">{item.workflowName}</td>
                                                    <td className="px-3 py-3 text-slate-600 dark:text-gray-400">{item.mode || "—"}</td>
                                                    <td className="px-3 py-3 text-slate-600 dark:text-gray-400">
                                                        {typeof item.product === "object" && item.product !== null
                                                            ? item.product.productDescription ||
                                                            item.product.productCode ||
                                                            "—"
                                                            : item.product || "—"}
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-600 dark:text-gray-400">
                                                        {typeof item.service === "object" && item.service !== null
                                                            ? item.service.serviceDescription ||
                                                            item.service.serviceCode ||
                                                            "—"
                                                            : item.service || "—"}
                                                    </td>
                                                    <td className="px-3 py-3 text-center text-slate-600 dark:text-gray-400">{milestoneCount}</td>
                                                    <td className="px-3 py-3 text-center text-slate-600 dark:text-gray-400">{mandatoryCount}</td>
                                                    <td className="px-3 py-3">
                                                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${statusStyles[statusText]}`}>
                                                            <span className={`h-1.5 w-1.5 rounded-full ${statusDots[statusText]}`} />
                                                            {statusText}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <div className="flex justify-center gap-1.5">
                                                            <button
                                                                onClick={() => onEditWorkflow?.(item)}
                                                                className="rounded px-2.5 py-1 text-[11px] font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                                                            >
                                                                Edit
                                                            </button>
                                                            {/* <button className="rounded px-2.5 py-1 text-[11px] font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">Copy</button> */}
                                                            <button
                                                                onClick={() => setViewWorkflow(item)}
                                                                className="rounded px-2.5 py-1 text-[11px] font-medium border border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-400 dark:hover:bg-blue-900/20"
                                                            >
                                                                View
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
            {/* Workflow Timeline View Popup */}
            {viewWorkflow && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
                    onClick={() => setViewWorkflow(null)}
                >
                    <div
                        className="w-full max-w-6xl overflow-hidden rounded-xl border border-slate-700 bg-[#151b2b] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Popup Header */}
                        <div className="flex items-center justify-between border-b border-slate-700 px-5 py-4">
                            <div>
                                <h2 className="text-base font-bold text-white">
                                    Workflow Timeline
                                </h2>

                                <p className="mt-1 text-xs text-slate-400">
                                    {viewWorkflow.workflowCode} -{" "}
                                    {viewWorkflow.workflowName}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setViewWorkflow(null)}
                                className="rounded-md p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        {/* Workflow Information */}
                        <div className="flex flex-wrap items-center gap-3 border-b border-slate-700 px-5 py-3">
                            <span className="rounded-md bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-400">
                                Mode: {viewWorkflow.mode || "—"}
                            </span>

                            <span className="rounded-md bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300">
                                Total milestones:{" "}
                                {viewWorkflow.workflowMilestones?.length || 0}
                            </span>

                            <span
                                className={`rounded-md px-3 py-1.5 text-xs font-medium ${viewWorkflow.active === true ||
                                    viewWorkflow.active === "Active"
                                    ? "bg-emerald-500/10 text-emerald-400"
                                    : "bg-rose-500/10 text-rose-400"
                                    }`}
                            >
                                {viewWorkflow.active === true ||
                                    viewWorkflow.active === "Active"
                                    ? "Active"
                                    : "Inactive"}
                            </span>
                        </div>

                        {/* Timeline */}
                        <div className="p-5 sm:p-7">
                            {getWorkflowMilestones(viewWorkflow).length === 0 ? (
                                <div className="py-12 text-center text-sm text-slate-400">
                                    No configured milestones found.
                                </div>
                            ) : (
                                <div className="overflow-x-auto pb-4">
                                    <div className="flex min-w-max items-start">
                                        {getWorkflowMilestones(viewWorkflow).map(
                                            (milestone, index, milestones) => {
                                                const status =
                                                    getMilestoneStatus(milestone);

                                                const milestoneObject =
                                                    milestone.milestone &&
                                                        typeof milestone.milestone === "object"
                                                        ? milestone.milestone
                                                        : {};

                                                const stage =
                                                    milestoneObject.stage ||
                                                    milestone.stage ||
                                                    "";

                                                const milestoneDate =
                                                    milestone.completedDate ||
                                                    milestone.actualDate ||
                                                    milestone.eventDate ||
                                                    milestone.milestoneDate;

                                                const isLast =
                                                    index === milestones.length - 1;

                                                return (
                                                    <div
                                                        key={
                                                            milestone.id ??
                                                            milestoneObject.id ??
                                                            `${index}-${milestone.sequenceNo}`
                                                        }
                                                        className="relative flex w-[145px] shrink-0 flex-col items-center"
                                                    >
                                                        {/* Connector */}
                                                        {!isLast && (
                                                            <div
                                                                className={`absolute left-1/2 top-[16px] h-[2px] w-full ${status === "completed"
                                                                    ? "bg-emerald-500"
                                                                    : "bg-slate-600"
                                                                    }`}
                                                            />
                                                        )}

                                                        {/* Milestone Icon */}
                                                        <div className="relative z-10 flex h-[34px] w-[34px] items-center justify-center rounded-full border-[4px] border-[#252e40] shadow-md">
                                                            {status === "completed" ? (
                                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-emerald-500">
                                                                    <CheckCircle2
                                                                        size={19}
                                                                        className="text-white"
                                                                    />
                                                                </div>
                                                            ) : status === "current" ? (
                                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-blue-600">
                                                                    <ArrowRight
                                                                        size={17}
                                                                        className="text-white"
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-600">
                                                                    <Clock3
                                                                        size={16}
                                                                        className="text-slate-300"
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Milestone Details */}
                                                        <div className="mt-3 w-full px-2 text-center">
                                                            <p
                                                                className={`text-[12px] font-semibold leading-4 ${status === "completed"
                                                                    ? "text-emerald-400"
                                                                    : status === "current"
                                                                        ? "text-blue-400"
                                                                        : "text-slate-300"
                                                                    }`}
                                                            >
                                                                {getMilestoneName(milestone)}
                                                            </p>

                                                            {stage && (
                                                                <p className="mt-1 text-[10px] text-slate-400">
                                                                    {stage}
                                                                </p>
                                                            )}

                                                            <p className="mt-1 text-[10px] text-slate-500">
                                                                Step{" "}
                                                                {milestone.sequenceNo ??
                                                                    milestone.seq ??
                                                                    (index + 1) * 10}
                                                            </p>

                                                            {milestoneDate && (
                                                                <p className="mt-1 text-[10px] font-semibold text-blue-400">
                                                                    {formatMilestoneDate(
                                                                        milestoneDate
                                                                    )}
                                                                </p>
                                                            )}

                                                            <span
                                                                className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[9px] font-medium ${status === "completed"
                                                                    ? "bg-emerald-500/10 text-emerald-400"
                                                                    : status === "current"
                                                                        ? "bg-blue-500/10 text-blue-400"
                                                                        : "bg-slate-700 text-slate-400"
                                                                    }`}
                                                            >
                                                                {status === "completed"
                                                                    ? "Completed"
                                                                    : status === "current"
                                                                        ? "In Progress"
                                                                        : "Configured"}
                                                            </span>

                                                            <p className="mt-2 text-[10px] text-slate-500">
                                                                {milestone.mandatory
                                                                    ? "Mandatory"
                                                                    : "Optional"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            }
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Legend */}
                        <div className="flex flex-wrap items-center gap-5 border-t border-slate-700 px-5 py-4">
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                <span className="text-[11px] text-slate-400">
                                    Completed
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                                <span className="text-[11px] text-slate-400">
                                    In Progress
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
                                <span className="text-[11px] text-slate-400">
                                    Configured / Upcoming
                                </span>
                            </div>

                            <div className="ml-auto">
                                <button
                                    type="button"
                                    onClick={() => setViewWorkflow(null)}
                                    className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MilestoneList;