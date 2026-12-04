import apiClient from "./apiClient";

export const workflowApi = {
    // ✅ Get all workflows for the list (Assuming this endpoint exists)
    getAllWorkflows: async (orgId) => {
        try {
            const res = await apiClient.get(
                "/api/commonmaster/getWorkflowByOrgId", // Adjust endpoint if different
                {
                    params: { orgId: orgId },
                }
            );
            const body = res?.data ?? res;
            return body?.paramObjectsMap?.workflowVO || [];
        } catch (error) {
            console.error("❌ Error fetching workflows:", error);
            throw error;
        }
    },

    // ✅ Get single workflow by ID for editing (Assuming this endpoint exists)
    getWorkflowById: async (workflowId) => {
        try {
            const res = await apiClient.get("/api/commonmaster/getWorkflowById", {
                params: { id: workflowId },
            });
            const body = res?.data ?? res;
            return body?.paramObjectsMap?.workflowVO || null;
        } catch (error) {
            console.error("❌ Error fetching workflow by id:", error);
            throw error;
        }
    },

    // ✅ Create or Update Workflow
    createUpdateWorkflow: async (payload) => {
        try {
            const res = await apiClient.put(
                "/api/commonmaster/createUpdateWorkflow",
                payload
            );
            return res?.data ?? res;
        } catch (error) {
            console.error("❌ Error saving workflow:", error);
            throw error;
        }
    },
};

export default workflowApi;