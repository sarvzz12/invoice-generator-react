import ClassicTemplate from "./ClassicTemplate";
import ModernTemplate from "./ModernTemplate";
import CorporateTemplate from "./CorporateTemplate";

function InvoicePreview({ invoice, id }) {
  const template = invoice?.template || "classic";

  return (
    <div id={id} className="invoice-paper-sheet">
      {template === "modern" && <ModernTemplate invoice={invoice} />}
      {template === "corporate" && <CorporateTemplate invoice={invoice} />}
      {template !== "modern" && template !== "corporate" && (
        <ClassicTemplate invoice={invoice} />
      )}
    </div>
  );
}

export default InvoicePreview;
