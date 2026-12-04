
import { useState } from "react";
import MilestoneList from "./MilestoneList";
import MilestoneForm from "./MilestoneForm";
import WorkflowForm from "./WorkflowForm";

export default function Milestone({ onBack }) {
    const [screen, setScreen] = useState("list");
    const [editData, setEditData] = useState(null);
    const [editWorkflowData, setEditWorkflowData] = useState(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleAdd = () => {
        setEditData(null);
        setScreen("form");
    };

    const handleEdit = (item) => {
        setEditData(item);
        setScreen("form");
    };

    const handleAddWorkflow = () => {
        setEditWorkflowData(null);
        setScreen("workflow");
    };

    const handleEditWorkflow = (workflow) => {
        setEditWorkflowData(workflow);
        setScreen("workflow");
    };

    const handleBackToList = () => {
        setScreen("list");
        setEditData(null);
        setEditWorkflowData(null);
        setRefreshTrigger((prev) => prev + 1);
    };

    const handleBackToPrevious = () => {
        if (onBack) {
            onBack();
        } else {
            window.history.back();
        }
    };

    return (
        <>
            {screen === "list" && (
                <MilestoneList
                    onAdd={handleAdd}
                    onEdit={handleEdit}
                    onAddWorkflow={handleAddWorkflow}
                    onEditWorkflow={handleEditWorkflow}
                    onBack={handleBackToPrevious}
                    refreshTrigger={refreshTrigger}
                />
            )}

            {screen === "form" && (
                <MilestoneForm
                    data={editData}
                    onBack={handleBackToList}
                />
            )}

            {screen === "workflow" && (
                <WorkflowForm
                    key={editWorkflowData?.id ?? "new-workflow"}
                    workflowId={editWorkflowData?.id ?? editWorkflowData?.workflowId ?? null}
                    onBack={handleBackToList}
                />
            )}
        </>
    );
}
