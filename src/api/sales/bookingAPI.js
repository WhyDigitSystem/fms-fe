// src/api/sales/bookingAPI.js

import apiClient from "../apiClient";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const unwrap = (response) => response?.data ?? response;

const getBody = (response) => {
    const body = unwrap(response);
    return body?.paramObjectsMap ?? body;
};

/* ------------------------------------------------------------------ */
/*  Booking API                                                        */
/* ------------------------------------------------------------------ */

const BookingAPI = {
    getBookingDocId: async (orgId) => {
        try {
            const response = await apiClient.get(
                `/api/sales/getBookingDocId?orgId=${orgId}`,
            );
            const body = getBody(response);
            return (
                body?.bookingDocId ??
                ""
            );
        } catch (err) {
            console.error("BookingAPI.getBookingDocId failed:", err);
            throw err;
        }
    },

    getBookingByOrgId: async (branchId, orgId) => {
        try {
            const res = await apiClient.get("/api/sales/getBookingByOrgId", {
                params: { branch: branchId, orgId },
            });
            const body = res;
            console.log("✅ BookingAPI.getBookingByOrgId response:", body);
            return body?.paramObjectsMap?.bookingResponseVO || [];
        } catch (error) {
            console.error("❌ Error fetching bookings:", error);
            throw error;
        }
    },

    getBookingById: async (id) => {
        try {
            const response = await apiClient.get(
                `/api/sales/getBookingById?id=${id}`,
            );
            return unwrap(response);
        } catch (err) {
            console.error("BookingAPI.getBookingById failed:", err);
            throw err;
        }
    },

    createUpdateBooking: async (payload, files = []) => {
        try {
            const formData = new FormData();

            const jsonBlob = new Blob([JSON.stringify(payload)], {
                type: "application/json",
            });
            formData.append("bookingDTO", jsonBlob);

            if (files && files.length > 0) {
                files.forEach((file) => {
                    formData.append("files", file);
                });
            }

            const res = await apiClient.put(
                "/api/sales/createUpdateBooking",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );
            return res?.data ?? res;
        } catch (error) {
            console.error("❌ Error saving booking:", error);
            throw error;
        }
    },

    getNextPsrSequenceNumber: async (orgId, branch, financialYear) => {
        try {
            const response = await apiClient.get(
                `/api/sales/getNextPsrSequenceNumber?branch=${branch}&financialYear=${financialYear}&orgId=${orgId}`,
            );
            return unwrap(response);
        } catch (err) {
            console.error("BookingAPI.getNextPsrSequenceNumber failed:", err);
            throw err;
        }
    },
};

export default BookingAPI;