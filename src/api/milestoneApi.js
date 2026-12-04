import apiClient from "./apiClient";

export const milestoneApi = {
    // ✅ Get all milestones for the list and workflow builder
    getAllMilestones: async (orgId) => {
        try {
            const res = await apiClient.get(
                "/api/commonmaster/getMilestoneByOrgId",
                {
                    params: { orgId: orgId },
                }
            );
            const body = res?.data ?? res;
            return body?.paramObjectsMap?.milestoneVO || [];
        } catch (error) {
            console.error("❌ Error fetching milestones:", error);
            throw error;
        }
    },

    // ✅ Get single milestone by ID for editing
    getMilestoneById: async (milestoneId) => {
        try {
            const res = await apiClient.get("/api/commonmaster/getMilestoneById", {
                params: { id: milestoneId },
            });
            const body = res?.data ?? res;
            return body?.paramObjectsMap?.milestoneVO || null;
        } catch (error) {
            console.error("❌ Error fetching milestone by id:", error);
            throw error;
        }
    },

    // ✅ Create or Update Milestone
    createUpdateMilestone: async (payload) => {
        try {
            const res = await apiClient.put(
                "/api/commonmaster/createUpdateMilestone",
                payload
            );
            return res?.data ?? res;
        } catch (error) {
            console.error("❌ Error saving milestone:", error);
            throw error;
        }
    },
};

export default milestoneApi;