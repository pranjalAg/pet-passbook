export const addDays = (iso: string, days: number) =>
    new Date(Date.parse(iso) + days * 86400000).toISOString().slice(0, 10);

export function nextDueDate(birthDate: string, category: "vaccine" | "deworming", doseDate: string) {
    const ageDays = Math.floor(
        (Date.parse(doseDate) - Date.parse(birthDate)) / 86400000
    );
    const isAdult = ageDays >= 365;
    const days = category === "vaccine" ? (isAdult ? 365 : 28) : isAdult ? 90 : 14;
    return { dueDate: addDays(doseDate, days), isAdult };
}

export function doseTiming(doseDate: string, prevDueDate?: string) {
    if (!prevDueDate) {
        return "on_time";
    }
    const diff = Math.round(
        (Date.parse(doseDate) - Date.parse(prevDueDate)) / 86400000
    );
    if (diff < 0) return "early";
    if (diff > 3) return "late";
    return "on_time";
}

export function rankAlerts(rows: any[], today: string) {
    return rows
        .map(row => {
            const overdueDays = Math.floor(
                (Date.parse(today) - Date.parse(row.due_date)) / 86400000
            );
            const isRedAlert = row.category !== "vaccine" && overdueDays > 14;
            return { ...row, overdueDays, isRedAlert };
        })
        .sort((a, b) => b.overdueDays - a.overdueDays);
}