import React from "react";

export type SuppliesTab = "types" | "templates" | "scheduled" | "current";

export function SuppliesHeader({
                                   onCreateType,
                                   onCreateTemplate,
                                   onCreateScheduled,
                                   activeTab,
                                   onTabChange,
                               }: {
    onCreateType: () => void;
    onCreateTemplate: () => void;
    onCreateScheduled: () => void;
    activeTab: SuppliesTab;
    onTabChange: (tab: SuppliesTab) => void;
}) {
    const tabs: { id: SuppliesTab; label: string }[] = [
        {id: "types", label: "Типы"},
        {id: "templates", label: "Шаблоны"},
        {id: "scheduled", label: "Планируемые"},
        {id: "current", label: "Текущие"},
    ];

    return (
        <>
            <div className="supplies-header" style={{ gap: 10, flexWrap: "wrap" }}>
                <button className="admin-button-secondary admin-button-secondary--ghost" onClick={onCreateType}>
                    + Добавить тип
                </button>
                <button className="admin-button-secondary admin-button-secondary--ghost" onClick={onCreateTemplate}>
                    + Добавить шаблон
                </button>

                <button className="admin-button-primary" onClick={onCreateScheduled}>
                    + Добавить планируемую (из шаблона)
                </button>
            </div>

            <div className="supplies-tabs" role="tablist" aria-label="Разделы поставок">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        role="tab"
                        type="button"
                        className={`supplies-tab ${activeTab === tab.id ? "is-active" : ""}`}
                        aria-selected={activeTab === tab.id}
                        onClick={() => onTabChange(tab.id)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
        </>
    );
}
