import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
    ArrowLeft, Search, Plus, GripVertical, ArrowUp, ArrowDown,
    Settings, X, Save
} from "lucide-react";
import { useToast } from "../../Toast/ToastContext";
import milestoneApi from "../../../api/milestoneApi";
import workflowApi from "../../../api/workflowApi";
import { departmentAPI } from "../../../api/departmentAPI";
import { productAPI } from "../../../api/productAPI";
import { serviceAPI } from "../../../api/serviceAPI";

const controlClasses =
    "w-full h-[38px] px-3 rounded-md border text-sm transition-colors " +
    "bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 " +
    "text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 " +
    "focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500";

const labelClasses = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5";

const toBoolActive = (v, fallback = true) => {
    if (v === undefined || v === null) return fallback;
    if (typeof v === "boolean") return v;
    return String(v).toLowerCase() === "active";
};

/* -------------------------------------------------------------------------- */
/* Inner form component — receives fully-loaded `workflow` and mounts cleanly */
/* -------------------------------------------------------------------------- */
const WorkflowFormInner = ({
    workflow,       // full record from getWorkflowById, or null for create
    isEdit,
    onBack,
}) => {
    const { addToast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    const getMasterId = (value) => {
        if (value === null || value === undefined || value === "") {
            return "";
        }

        if (typeof value === "object") {
            return String(
                value.id ??
                value.productId ??
                value.productID ??
                value.serviceId ??
                value.serviceID ??
                ""
            );
        }

        return String(value);
    };

    // Resolve an existing workflow value against the master dropdown list.
    const resolveMasterValue = (value, list, codeField, descriptionField) => {
        if (value === null || value === undefined || value === "") {
            return "";
        }

        // If the API returns an object containing the master ID.
        const objectId = getMasterId(value);

        if (typeof value === "object") {
            return objectId;
        }

        const existingValue = String(value);

        // If the API returns an ID.
        const matchedById = list.find(
            (item) => String(item.id) === existingValue
        );

        if (matchedById) {
            return String(matchedById.id);
        }

        // If the API returns productCode/serviceCode or description.
        const matchedByCodeOrDescription = list.find(
            (item) =>
                String(item[codeField] || "").toLowerCase() === existingValue.toLowerCase() ||
                String(item[descriptionField] || "").toLowerCase() === existingValue.toLowerCase()
        );

        return matchedByCodeOrDescription
            ? String(matchedByCodeOrDescription.id)
            : "";
    };

    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm({
        defaultValues: {
            workflowCode: workflow?.workflowCode || "",
            workflowName: workflow?.workflowName || "",
            mode: workflow?.mode || "Sea",
            product: getMasterId(workflow?.productId ?? workflow?.product),
            service: getMasterId(workflow?.serviceId ?? workflow?.service),
            active: toBoolActive(workflow?.active, true),
        },
    });

    const [searchTerm, setSearchTerm] = useState("");
    const [availableMilestones, setAvailableMilestones] = useState([]);
    const [isLoadingMilestones, setIsLoadingMilestones] = useState(false);
    const [configured, setConfigured] = useState([]);

    const [departments, setDepartments] = useState([]);
    const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingMilestone, setEditingMilestone] = useState(null);

    const [products, setProducts] = useState([]);
    const [services, setServices] = useState([]);

    const [isLoadingProducts, setIsLoadingProducts] = useState(false);
    const [isLoadingServices, setIsLoadingServices] = useState(false);

    // Fetch milestones
    useEffect(() => {
        const fetchMilestones = async () => {
            try {
                setIsLoadingMilestones(true);
                const orgId = localStorage.getItem("orgId");
                const res = await milestoneApi.getAllMilestones(orgId);
                const activeMilestones = (Array.isArray(res) ? res : []).filter(
                    (m) => m.active === "Active" || m.active === true
                );
                setAvailableMilestones(activeMilestones);
            } catch (error) {
                console.error("Failed to load milestones:", error);
                addToast("Failed to load available milestones", "error");
            } finally {
                setIsLoadingMilestones(false);
            }
        };
        fetchMilestones();
    }, [addToast]);

    useEffect(() => {
        let cancelled = false;

        const fetchProducts = async () => {
            try {
                setIsLoadingProducts(true);

                const orgId = localStorage.getItem("orgId");
                const res = await productAPI.getAll(orgId);

                console.log("Fetched products:", res);

                const productList = Array.isArray(res) ? res : [];

                const activeProducts = productList.filter(
                    (item) =>
                        item.active === "Active" ||
                        item.active === true
                );

                if (!cancelled) {
                    setProducts(activeProducts);
                }
            } catch (error) {
                console.error("Failed to load products:", error);

                if (!cancelled) {
                    addToast("Failed to load products", "error");
                }
            } finally {
                if (!cancelled) {
                    setIsLoadingProducts(false);
                }
            }
        };

        fetchProducts();

        return () => {
            cancelled = true;
        };
    }, [addToast]);

    useEffect(() => {
        let cancelled = false;

        const fetchServices = async () => {
            try {
                setIsLoadingServices(true);

                const orgId = localStorage.getItem("orgId");
                const res = await serviceAPI.getAll(orgId);

                console.log("Fetched services:", res);

                const serviceList = Array.isArray(res) ? res : [];

                const activeServices = serviceList.filter(
                    (item) =>
                        item.active === "Active" ||
                        item.active === true
                );

                if (!cancelled) {
                    setServices(activeServices);
                }
            } catch (error) {
                console.error("Failed to load services:", error);

                if (!cancelled) {
                    addToast("Failed to load services", "error");
                }
            } finally {
                if (!cancelled) {
                    setIsLoadingServices(false);
                }
            }
        };

        fetchServices();

        return () => {
            cancelled = true;
        };
    }, [addToast]);

    useEffect(() => {
        if (!isEdit || !workflow || products.length === 0) return;

        const existingProduct =
            workflow.productId ?? workflow.product;

        console.log("Workflow Product Value:", existingProduct);
        console.log("Available Products:", products);

        const selectedProduct = resolveMasterValue(
            existingProduct,
            products,
            "productCode",
            "productDescription"
        );

        console.log("Resolved Product ID:", selectedProduct);

        if (selectedProduct) {
            setValue("product", selectedProduct, {
                shouldValidate: true,
                shouldDirty: false,
            });
        }
    }, [isEdit, workflow, products, setValue]);

    useEffect(() => {
        if (!isEdit || !workflow || services.length === 0) return;

        const existingService =
            workflow.serviceId ?? workflow.service;

        console.log("Workflow Service Value:", existingService);
        console.log("Available Services:", services);

        const selectedService = resolveMasterValue(
            existingService,
            services,
            "serviceCode",
            "serviceDescription"
        );

        console.log("Resolved Service ID:", selectedService);

        if (selectedService) {
            setValue("service", selectedService, {
                shouldValidate: true,
                shouldDirty: false,
            });
        }
    }, [isEdit, workflow, services, setValue]);

    // Fetch departments
    useEffect(() => {
        const fetchDepartments = async () => {
            try {
                setIsLoadingDepartments(true);
                const orgId = localStorage.getItem("orgId");
                const res = await departmentAPI.getAllDepartments(orgId);
                const list = res?.paramObjectsMap?.departmentVOs || [];
                const activeDepartments = list.filter(
                    (d) => d.active === "Active" || d.active === true
                );
                setDepartments(activeDepartments);
            } catch (error) {
                console.error("Failed to load departments:", error);
                addToast("Failed to load departments", "error");
            } finally {
                setIsLoadingDepartments(false);
            }
        };
        fetchDepartments();
    }, [addToast]);

    // Map workflowMilestones -> UI state
    useEffect(() => {
        if (!isEdit) {
            setConfigured([]);
            return;
        }
        if (!workflow?.workflowMilestones || availableMilestones.length === 0) return;

        const mapped = workflow.workflowMilestones
            .slice()
            .sort((a, b) => (a.sequenceNo || 0) - (b.sequenceNo || 0))
            .map((wm) => {
                const msObj =
                    wm.milestone && typeof wm.milestone === "object" ? wm.milestone : null;
                const milestoneId = msObj?.id ?? wm.milestone;
                const fallback = availableMilestones.find((m) => m.id === milestoneId) || {};

                const deptObj =
                    wm.department && typeof wm.department === "object" ? wm.department : null;
                const departmentValue = deptObj
                    ? String(deptObj.id)
                    : wm.department != null
                        ? String(wm.department)
                        : "";

                return {
                    id: milestoneId,
                    milestoneName: msObj?.milestoneName || fallback.milestoneName || "Unknown",
                    stage: msObj?.stage || fallback.stage || "Unknown",
                    seq: wm.sequenceNo ?? 10,
                    settings: {
                        mandatory: wm.mandatory ?? true,
                        customerVisibility: wm.customerVisibility ?? true,
                        sendCustomerNotification: wm.sendCustomerNotification ?? false,
                        supportingDocumentRequired: wm.supportingDocumentRequired ?? false,
                        allowBackdatedEntry: wm.allowBackdatedEntry ?? false,
                        department: departmentValue,
                        updateType: wm.updateType || "Manual",
                        eventDateType: wm.eventDateType || "",
                        automaticEventSource: wm.automaticEventSource || "",
                        slaDuration: wm.slaDuration ?? "",
                        durationUnit: wm.durationUnit || "Hours",
                        slaReference: wm.slaReference || "None",
                        wmId: wm.id || 0,
                    },
                };
            });
        setConfigured(mapped);
    }, [isEdit, workflow, availableMilestones]);

    const filteredAvailable = availableMilestones.filter(
        (m) =>
            m.milestoneName?.toLowerCase().includes(searchTerm.toLowerCase()) &&
            !configured.some((c) => c.id === m.id)
    );

    const handleAdd = (milestone) => {
        const nextSeq =
            configured.length > 0 ? Math.max(...configured.map((c) => c.seq)) + 10 : 10;
        setConfigured([
            ...configured,
            {
                ...milestone,
                seq: nextSeq,
                settings: {
                    mandatory: true,
                    customerVisibility: true,
                    sendCustomerNotification: false,
                    supportingDocumentRequired: false,
                    allowBackdatedEntry: false,
                    department: "",
                    updateType: "Manual",
                    eventDateType: "",
                    automaticEventSource: "",
                    slaDuration: "",
                    durationUnit: "Hours",
                    slaReference: "None",
                },
            },
        ]);
    };

    const handleRemove = (id) => {
        const updated = configured.filter((c) => c.id !== id);
        setConfigured(updated.map((item, idx) => ({ ...item, seq: (idx + 1) * 10 })));
    };

    const moveUp = (index) => {
        if (index === 0) return;
        const updated = [...configured];
        [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
        setConfigured(updated.map((item, idx) => ({ ...item, seq: (idx + 1) * 10 })));
    };

    const moveDown = (index) => {
        if (index === configured.length - 1) return;
        const updated = [...configured];
        [updated[index + 1], updated[index]] = [updated[index], updated[index + 1]];
        setConfigured(updated.map((item, idx) => ({ ...item, seq: (idx + 1) * 10 })));
    };

    const openSettings = (milestone) => {
        setEditingMilestone(JSON.parse(JSON.stringify(milestone)));
        setDrawerOpen(true);
    };

    const updateEditingSettings = (key, value) => {
        setEditingMilestone((prev) => ({
            ...prev,
            settings: { ...prev.settings, [key]: value },
        }));
    };

    const saveSettings = (e) => {
        if (e) e.preventDefault();
        setConfigured(
            configured.map((c) => (c.id === editingMilestone.id ? editingMilestone : c))
        );
        setDrawerOpen(false);
    };

    const onSubmitWorkflow = async (formData) => {
        if (configured.length === 0) {
            addToast("Please configure at least one milestone.", "error");
            return;
        }

        try {
            setIsSaving(true);
            const orgId = localStorage.getItem("orgId");
            const userName = localStorage.getItem("userName");

            const payload = {
                active: Boolean(formData.active),
                cancelRemarks: "",
                createdBy: userName || "System",
                ...(isEdit && workflow?.id ? { id: workflow.id } : {}),
                mode: formData.mode || "Sea",
                orgId: Number(orgId) || 0,

                // Send selected Product and Service IDs
                product: Number(formData.product),
                service: Number(formData.service),

                workflowCode: formData.workflowCode,
                workflowName: formData.workflowName,

                workflowMilestones: configured.map((c) => ({
                    ...(isEdit && c.settings.wmId ? { id: c.settings.wmId } : {}),
                    allowBackdatedEntry: c.settings.allowBackdatedEntry,
                    automaticEventSource: c.settings.automaticEventSource || "",
                    customerVisibility: c.settings.customerVisibility,
                    department: Number(c.settings.department) || 0,
                    durationUnit: c.settings.durationUnit || "",
                    eventDateType: c.settings.eventDateType || "",
                    mandatory: c.settings.mandatory,
                    milestone: c.id,
                    sendCustomerNotification: c.settings.sendCustomerNotification,
                    sequenceNo: c.seq,
                    slaDuration: Number(c.settings.slaDuration) || 0,
                    slaReference: c.settings.slaReference || "None",
                    supportingDocumentRequired: c.settings.supportingDocumentRequired,
                    updateType: c.settings.updateType || "Manual",
                })),
            };

            console.log("Workflow save payload:", payload);

            const res = await workflowApi.createUpdateWorkflow(payload);

            if (res && (res.status === true || res.statusCode === 200 || res.success)) {
                addToast(`Workflow ${isEdit ? "updated" : "created"} successfully!`, "success");
                onBack();
            } else {
                addToast(res?.message || "Failed to save workflow", "error");
            }
        } catch (error) {
            console.error("Save Workflow Error:", error);
            addToast("Error saving workflow. Please try again.", "error");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="min-h-screen w-full bg-slate-50 dark:bg-gray-900 relative overflow-hidden">
            <div className="w-full p-4 sm:p-6 lg:p-8 space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={onBack}
                            className="p-2 rounded-md hover:bg-slate-200 dark:hover:bg-gray-800 text-slate-600 dark:text-gray-300 transition-colors"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                            {isEdit ? "Edit Workflow" : "Workflow builder"}
                        </h1>
                    </div>
                    <button
                        onClick={onBack}
                        className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-md bg-white hover:bg-slate-50 text-slate-700 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                        Back to workflows
                    </button>
                </div>

                {/* Basic Info */}
                <div className="bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl p-5 shadow-sm">
                    <form id="workflow-form" onSubmit={handleSubmit(onSubmitWorkflow)}>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                            <div>
                                <label className={labelClasses}>
                                    Workflow Code <span className="text-red-500">*</span>
                                </label>
                                <input
                                    {...register("workflowCode", { required: true })}
                                    className={controlClasses}
                                    placeholder="e.g. WF1"
                                />
                                {errors.workflowCode && (
                                    <p className="text-red-500 text-xs mt-1">Code is required</p>
                                )}
                            </div>
                            <div>
                                <label className={labelClasses}>
                                    Workflow Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    {...register("workflowName", { required: true })}
                                    className={controlClasses}
                                    placeholder="e.g. Sea Export – FCL"
                                />
                                {errors.workflowName && (
                                    <p className="text-red-500 text-xs mt-1">Name is required</p>
                                )}
                            </div>

                            <div>
                                <label className={labelClasses}>Mode</label>
                                <select {...register("mode")} className={controlClasses}>
                                    <option value="Sea">Sea</option>
                                    <option value="Air">Air</option>
                                    <option value="Road">Road</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClasses}>Product</label>

                                <select
                                    {...register("product", {
                                        required: "Please select a product",
                                    })}
                                    className={controlClasses}
                                    disabled={isLoadingProducts}
                                >
                                    <option value="">
                                        {isLoadingProducts ? "Loading products..." : "Select Product"}
                                    </option>

                                    {products.map((item) => (
                                        <option key={item.id} value={String(item.id)}>
                                            {item.productDescription || item.productCode}
                                        </option>
                                    ))}
                                </select>

                                {errors.product && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.product.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className={labelClasses}>Service</label>

                                <select
                                    {...register("service", {
                                        required: "Please select a service",
                                    })}
                                    className={controlClasses}
                                    disabled={isLoadingServices}
                                >
                                    <option value="">
                                        {isLoadingServices ? "Loading services..." : "Select Service"}
                                    </option>

                                    {services.map((item) => (
                                        <option key={item.id} value={String(item.id)}>
                                            {item.serviceDescription || item.serviceCode}
                                        </option>
                                    ))}
                                </select>

                                {errors.service && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.service.message}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center pt-6">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        {...register("active")}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-slate-700 dark:text-gray-300">
                                        Active workflow
                                    </span>
                                </label>
                            </div>
                        </div>
                    </form>
                </div>

                {/* Builder Columns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Left: Available */}
                    <div className="bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl shadow-sm flex flex-col h-[500px]">
                        <div className="p-4 border-b border-slate-100 dark:border-gray-700">
                            <h2 className="text-base font-bold text-slate-800 dark:text-white">
                                Available milestones
                            </h2>
                            <div className="relative mt-3">
                                <Search
                                    size={16}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    type="text"
                                    placeholder="Search milestones"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className={`${controlClasses} pl-9`}
                                />
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {isLoadingMilestones ? (
                                <p className="text-center text-sm text-slate-500 py-4">
                                    Loading milestones...
                                </p>
                            ) : filteredAvailable.length === 0 ? (
                                <p className="text-center text-sm text-slate-500 py-4">
                                    No milestones found.
                                </p>
                            ) : (
                                filteredAvailable.map((m) => (
                                    <div
                                        key={m.id}
                                        className="flex items-center justify-between p-3 border border-slate-200 dark:border-gray-700 rounded-lg hover:border-blue-300 dark:hover:border-blue-700 transition-colors bg-slate-50 dark:bg-gray-900/50"
                                    >
                                        <div className="flex items-center gap-3">
                                            <GripVertical
                                                size={16}
                                                className="text-slate-400 cursor-grab"
                                            />
                                            <div>
                                                <p className="text-sm font-medium text-slate-800 dark:text-gray-200">
                                                    {m.milestoneName}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-gray-400">
                                                    {m.stage}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleAdd(m)}
                                            className="p-1.5 border border-slate-300 dark:border-gray-600 rounded hover:bg-slate-200 dark:hover:bg-gray-700"
                                        >
                                            <Plus
                                                size={16}
                                                className="text-slate-600 dark:text-gray-300"
                                            />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Right: Configured */}
                    <div className="bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl shadow-sm flex flex-col h-[500px]">
                        <div className="p-4 border-b border-slate-100 dark:border-gray-700">
                            <h2 className="text-base font-bold text-slate-800 dark:text-white">
                                Configured milestones ({configured.length})
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                                Drag to reorder or use arrow buttons.
                            </p>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {configured.map((m, index) => (
                                <div
                                    key={m.id}
                                    className="flex items-center justify-between p-3 border border-slate-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
                                >
                                    <div className="flex items-center gap-3">
                                        <GripVertical
                                            size={16}
                                            className="text-slate-300 dark:text-gray-600"
                                        />
                                        <div>
                                            <p className="text-sm font-medium text-slate-800 dark:text-gray-200">
                                                <span className="text-blue-600 dark:text-blue-400 font-bold mr-2">
                                                    {m.seq}
                                                </span>
                                                {m.milestoneName}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-gray-400">
                                                {m.settings.mandatory ? "Mandatory" : "Optional"} ·{" "}
                                                {m.settings.customerVisibility
                                                    ? "Customer visible"
                                                    : "Internal"}{" "}
                                                · {m.settings.updateType}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => moveUp(index)}
                                            disabled={index === 0}
                                            className="p-1.5 border border-slate-200 dark:border-gray-700 rounded hover:bg-slate-100 dark:hover:bg-gray-700 disabled:opacity-30"
                                        >
                                            <ArrowUp
                                                size={14}
                                                className="text-slate-600 dark:text-gray-300"
                                            />
                                        </button>
                                        <button
                                            onClick={() => moveDown(index)}
                                            disabled={index === configured.length - 1}
                                            className="p-1.5 border border-slate-200 dark:border-gray-700 rounded hover:bg-slate-100 dark:hover:bg-gray-700 disabled:opacity-30"
                                        >
                                            <ArrowDown
                                                size={14}
                                                className="text-slate-600 dark:text-gray-300"
                                            />
                                        </button>
                                        <button
                                            onClick={() => openSettings(m)}
                                            className="p-1.5 border border-slate-200 dark:border-gray-700 rounded hover:bg-slate-100 dark:hover:bg-gray-700 text-slate-600 dark:text-gray-300"
                                        >
                                            <Settings size={14} />
                                        </button>
                                        <button
                                            onClick={() => handleRemove(m.id)}
                                            className="p-1.5 border border-slate-200 dark:border-gray-700 rounded hover:bg-rose-50 text-slate-600 hover:text-rose-600 dark:text-gray-300 dark:hover:text-rose-400 dark:hover:bg-rose-900/30"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {configured.length === 0 && (
                                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                                    Add milestones from the left panel.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-5 py-2.5 rounded-md border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="px-5 py-2.5 rounded-md border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors"
                    >
                        Preview Timeline
                    </button>
                    <button
                        type="submit"
                        form="workflow-form"
                        disabled={isSaving}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors disabled:opacity-70"
                    >
                        <Save size={16} />
                        {isSaving ? "Saving..." : "Save Workflow"}
                    </button>
                </div>
            </div>

            {/* Settings Drawer */}
            {drawerOpen && editingMilestone && (
                <>
                    <div
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity"
                        onClick={() => setDrawerOpen(false)}
                    />
                    <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white dark:bg-gray-800 shadow-2xl z-50 transform transition-transform duration-300 flex flex-col">
                        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-gray-700">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                {editingMilestone.milestoneName} · Settings
                            </h3>
                            <button
                                onClick={() => setDrawerOpen(false)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-gray-300 rounded-md"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={saveSettings} className="flex-1 overflow-y-auto p-5 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClasses}>Department</label>
                                    <select
                                        value={editingMilestone.settings.department || ""}
                                        onChange={(e) => updateEditingSettings("department", e.target.value)}
                                        className={controlClasses}
                                        disabled={isLoadingDepartments}
                                    >
                                        <option value="">
                                            {isLoadingDepartments ? "Loading..." : "Select department"}
                                        </option>
                                        {departments.map((d) => (
                                            <option key={d.id} value={d.id}>
                                                {d.department} ({d.code})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClasses}>Update type</label>
                                    <select
                                        value={editingMilestone.settings.updateType || "Manual"}
                                        onChange={(e) => updateEditingSettings("updateType", e.target.value)}
                                        className={controlClasses}
                                    >
                                        <option value="Manual">Manual</option>
                                        <option value="Automatic">Automatic</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClasses}>Event date type</label>
                                    <input
                                        type="text"
                                        value={editingMilestone.settings.eventDateType || ""}
                                        onChange={(e) => updateEditingSettings("eventDateType", e.target.value)}
                                        className={controlClasses}
                                        placeholder="Select..."
                                    />
                                </div>
                                <div>
                                    <label className={labelClasses}>Automatic event source</label>
                                    <input
                                        type="text"
                                        value={editingMilestone.settings.automaticEventSource || ""}
                                        onChange={(e) => updateEditingSettings("automaticEventSource", e.target.value)}
                                        className={controlClasses}
                                        placeholder="Select..."
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClasses}>SLA duration</label>
                                    <input
                                        type="number"
                                        value={editingMilestone.settings.slaDuration || ""}
                                        onChange={(e) => updateEditingSettings("slaDuration", e.target.value)}
                                        className={controlClasses}
                                        placeholder="e.g. 24"
                                    />
                                </div>
                                <div>
                                    <label className={labelClasses}>Duration unit</label>
                                    <select
                                        value={editingMilestone.settings.durationUnit || "Hours"}
                                        onChange={(e) => updateEditingSettings("durationUnit", e.target.value)}
                                        className={controlClasses}
                                    >
                                        <option value="Hours">Hours</option>
                                        <option value="Days">Days</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className={labelClasses}>SLA reference</label>
                                <select
                                    value={editingMilestone.settings.slaReference || "None"}
                                    onChange={(e) => updateEditingSettings("slaReference", e.target.value)}
                                    className={controlClasses}
                                >
                                    <option value="None">None</option>
                                    <option value="Job Opening">Job Opening</option>
                                    <option value="Arrival">Arrival</option>
                                </select>
                            </div>

                            <div className="space-y-3 pt-3">
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editingMilestone.settings.mandatory || false}
                                        onChange={(e) => updateEditingSettings("mandatory", e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-slate-700 dark:text-gray-300">
                                        Mandatory milestone
                                    </span>
                                </label>
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editingMilestone.settings.customerVisibility || false}
                                        onChange={(e) => updateEditingSettings("customerVisibility", e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-slate-700 dark:text-gray-300">
                                        Customer visibility
                                    </span>
                                </label>
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editingMilestone.settings.sendCustomerNotification || false}
                                        onChange={(e) => updateEditingSettings("sendCustomerNotification", e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-slate-700 dark:text-gray-300">
                                        Send customer notification
                                    </span>
                                </label>
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editingMilestone.settings.supportingDocumentRequired || false}
                                        onChange={(e) => updateEditingSettings("supportingDocumentRequired", e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-slate-700 dark:text-gray-300">
                                        Supporting document required
                                    </span>
                                </label>
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editingMilestone.settings.allowBackdatedEntry || false}
                                        onChange={(e) => updateEditingSettings("allowBackdatedEntry", e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-slate-700 dark:text-gray-300">
                                        Allow backdated entry
                                    </span>
                                </label>
                            </div>
                        </form>

                        <div className="p-5 border-t border-slate-100 dark:border-gray-700 flex justify-end gap-3 bg-slate-50 dark:bg-gray-800/80">
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                className="px-4 py-2 rounded-md border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={saveSettings}
                                className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                            >
                                Apply settings
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

/* -------------------------------------------------------------------------- */
/* Outer wrapper — fetches the full record, then mounts the inner form fresh */
/* -------------------------------------------------------------------------- */

const WorkflowForm = ({ workflowId, onBack }) => {
    const { addToast } = useToast();

    const isEdit = workflowId !== null && workflowId !== undefined;

    const [workflow, setWorkflow] = useState(null);
    const [isLoadingWorkflow, setIsLoadingWorkflow] = useState(isEdit);

    useEffect(() => {
        let cancelled = false;

        const loadWorkflow = async () => {
            if (!isEdit) {
                setWorkflow(null);
                setIsLoadingWorkflow(false);
                return;
            }

            try {
                setIsLoadingWorkflow(true);

                console.log("Calling Workflow GetById:", workflowId);

                const response = await workflowApi.getWorkflowById(workflowId);

                console.log("Workflow GetById Response:", response);

                if (!cancelled) {
                    setWorkflow(response);
                }
            } catch (error) {
                console.error("Workflow GetById Error:", error);

                if (!cancelled) {
                    addToast("Failed to load workflow details", "error");
                }
            } finally {
                if (!cancelled) {
                    setIsLoadingWorkflow(false);
                }
            }
        };

        loadWorkflow();

        return () => {
            cancelled = true;
        };
    }, [workflowId, isEdit]);

    if (isLoadingWorkflow) {
        return <div className="p-6 text-center">Loading workflow...</div>;
    }

    if (isEdit && !workflow) {
        return (
            <div className="p-6 text-center">
                <p>Unable to load workflow details.</p>
                <button
                    type="button"
                    onClick={onBack}
                    className="mt-4 rounded bg-gray-200 px-4 py-2"
                >
                    Back
                </button>
            </div>
        );
    }

    return (
        <WorkflowFormInner
            key={workflowId ?? "new"}
            workflow={workflow}
            isEdit={isEdit}
            onBack={onBack}
        />
    );
};

export default WorkflowForm;