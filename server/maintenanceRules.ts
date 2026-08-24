export function shouldBlockForMaintenance(input: { maintenanceEnabled: boolean; role: "admin" | "professor" | "aluno" | "secretaria" }) {
  return input.maintenanceEnabled && input.role !== "admin";
}
