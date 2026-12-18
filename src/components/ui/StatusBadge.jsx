const STATUS_LABELS = {
  draft: "Draft",
  sent: "Pending",
  paid: "Paid",
  overdue: "Overdue",
};

function StatusBadge({ status }) {
  const normalized = STATUS_LABELS[status] ? status : "draft";
  return (
    <span className={`status-pill status-${normalized}`}>
      <span className="status-dot" />
      {STATUS_LABELS[normalized]}
    </span>
  );
}

export default StatusBadge;
