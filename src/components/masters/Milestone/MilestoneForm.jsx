import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Save, X, Check } from "lucide-react";
import { useToast } from "../../Toast/ToastContext";
import milestoneApi from "../../../api/milestoneApi";

const controlClasses =
    "w-full h-[38px] px-3 rounded-md border text-sm transition-colors " +
    "bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 " +
    "text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 " +
    "focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 " +
    "disabled:bg-gray-100 disabled:cursor-not-allowed dark:disabled:bg-gray-800";

const labelClasses =
    "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5";

const MilestoneForm = ({ data, onBack }) => {
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const isEdit = !!data;

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm({
        defaultValues: {
            milestoneCode: data?.milestoneCode || data?.code || "",
            milestoneName: data?.milestoneName || data?.name || "",
            stage: data?.stage || "Booking",
            description: data?.description === "—" ? "" : (data?.description || ""),
            // Normalize active to boolean — API may return "Active" string
            active:
                data?.active !== undefined
                    ? (data.active === true || data.active === "Active")
                    : (data?.status !== "Inactive"),
        },
    });

    const onSubmit = async (formData) => {
        try {
            setLoading(true);

            const orgId = localStorage.getItem("orgId");
            const userName = localStorage.getItem("userName");

            // Construct base payload — active sent as strict boolean
            const payload = {
                active: Boolean(formData.active),
                cancelRemarks: "",
                createdBy: userName || "System",
                description: formData.description || "",
                milestoneCode: formData.milestoneCode,
                milestoneName: formData.milestoneName,
                orgId: Number(orgId) || 0,
                stage: formData.stage,
            };

            // Only add ID if updating an existing record
            if (isEdit) {
                payload.id = data.id;
            }

            const res = await milestoneApi.createUpdateMilestone(payload);

            if (res && (res.status === true || res.statusCode === 200 || res.success)) {
                addToast(
                    `Milestone ${isEdit ? "updated" : "created"} successfully`,
                    "success"
                );
                onBack();
            } else {
                addToast(res?.message || "Failed to save milestone", "error");
            }
        } catch (error) {
            console.error(error);
            addToast("Error saving milestone. Please try again.", "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full bg-slate-50 dark:bg-gray-900 p-4 sm:p-6 lg:p-8">
            <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-gray-700">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {isEdit ? "Edit Milestone" : "Create Milestone"}
                    </h2>
                    <button
                        type="button"
                        onClick={onBack}
                        className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors dark:hover:bg-gray-700"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">

                    {/* Row 1: Code & Name */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className={labelClasses}>
                                Milestone Code <span className="text-red-500">*</span>
                            </label>
                            <Controller
                                name="milestoneCode"
                                control={control}
                                rules={{ required: "Code is required" }}
                                render={({ field }) => (
                                    <input
                                        {...field}
                                        className={`${controlClasses} ${errors.milestoneCode ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                                        placeholder="e.g. AWI"
                                    />
                                )}
                            />
                            {errors.milestoneCode && (
                                <p className="text-red-500 text-xs mt-1">{errors.milestoneCode.message}</p>
                            )}
                        </div>

                        <div>
                            <label className={labelClasses}>
                                Milestone Name <span className="text-red-500">*</span>
                            </label>
                            <Controller
                                name="milestoneName"
                                control={control}
                                rules={{ required: "Name is required" }}
                                render={({ field }) => (
                                    <input
                                        {...field}
                                        className={`${controlClasses} ${errors.milestoneName ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                                        placeholder="e.g. Air Waybill Issued"
                                    />
                                )}
                            />
                            {errors.milestoneName && (
                                <p className="text-red-500 text-xs mt-1">{errors.milestoneName.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Row 2: Stage */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className={labelClasses}>
                                Stage <span className="text-red-500">*</span>
                            </label>
                            <Controller
                                name="stage"
                                control={control}
                                rules={{ required: "Stage is required" }}
                                render={({ field }) => (
                                    <select
                                        {...field}
                                        className={`${controlClasses} ${errors.stage ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                                    >
                                        <option value="" disabled>Select stage</option>
                                        <option value="Booking">Booking</option>
                                        <option value="Documentation">Documentation</option>
                                        <option value="Arrival">Arrival</option>
                                        <option value="Departure">Departure</option>
                                    </select>
                                )}
                            />
                            {errors.stage && (
                                <p className="text-red-500 text-xs mt-1">{errors.stage.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Row 3: Description */}
                    <div>
                        <label className={labelClasses}>Description</label>
                        <Controller
                            name="description"
                            control={control}
                            render={({ field }) => (
                                <textarea
                                    {...field}
                                    rows={4}
                                    className={`${controlClasses} h-auto py-2 resize-y`}
                                    placeholder="Enter description here..."
                                />
                            )}
                        />
                    </div>

                    {/* Row 4: Active Status */}
                    <div className="flex items-center gap-2 pt-2">
                        <Controller
                            name="active"
                            control={control}
                            render={({ field }) => {
                                const isActive = Boolean(field.value);
                                return (
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isActive ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300 dark:bg-gray-800 dark:border-gray-600'}`}>
                                            {isActive && <Check size={14} className="text-white" />}
                                        </div>
                                        <input
                                            type="checkbox"
                                            className="hidden"
                                            checked={isActive}
                                            onChange={(e) => field.onChange(e.target.checked)}
                                        />
                                        <span className="text-sm text-slate-700 dark:text-gray-300">Active status</span>
                                    </label>
                                );
                            }}
                        />
                    </div>

                    {/* Footer Buttons */}
                    <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-gray-700">
                        <button
                            type="button"
                            onClick={onBack}
                            className="px-5 py-2.5 rounded-md border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-70 transition-colors shadow-sm"
                        >
                            <Save size={16} />
                            {loading ? "Saving..." : "Save Milestone"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default MilestoneForm;