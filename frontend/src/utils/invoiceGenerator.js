import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const generateInvoicePDF = (order) => {
  const doc = new jsPDF();

  // Brand Header
  doc.setFillColor(11, 23, 19); // #0B1713
  doc.rect(0, 0, 210, 36, "F");

  doc.setTextColor(255, 233, 176); // #FFE9B0
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("NUVORA", 14, 18);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(208, 197, 175);
  doc.text("HAUTE HORLOGERIE • CERTIFIED LUXURY TIMEPIECES", 14, 26);

  doc.setTextColor(255, 233, 176);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("TAX INVOICE", 196, 20, { align: "right" });

  // Order Info & Shipping Address
  doc.setTextColor(40, 40, 40);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Order Details", 14, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Order ID: ${order.orderId}`, 14, 55);
  doc.text(
    `Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })}`,
    14,
    61,
  );
  doc.text(`Payment Method: ${order.paymentMethod || "COD"}`, 14, 67);
  doc.text(`Order Status: ${order.orderStatus}`, 14, 73);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Billed & Shipped To", 120, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const addr = order.shippingAddress || {};
  doc.text(addr.fullName || "", 120, 55);
  doc.text(addr.streetAddress || "", 120, 61, { maxWidth: 75 });
  doc.text(
    `${addr.city || ""}, ${addr.state || ""} - ${addr.pincode || ""}`,
    120,
    70,
  );
  doc.text(`Phone: ${addr.phone || ""}`, 120, 76);

  // Items Table
  const tableRows = (order.items || []).map((item, idx) => [
    idx + 1,
    `${item.brand ? item.brand + " - " : ""}${item.name}${item.color ? ` (${item.color})` : ""}`,
    item.itemStatus || "Active",
    item.quantity,
    `Rs. ${item.price?.toLocaleString("en-IN")}`,
    `Rs. ${(item.price * item.quantity).toLocaleString("en-IN")}`,
  ]);

  autoTable(doc, {
    startY: 86,
    head: [["#", "Timepiece", "Status", "Qty", "Unit Price", "Total"]],
    body: tableRows,
    headStyles: {
      fillColor: [11, 23, 19],
      textColor: [255, 233, 176],
      fontStyle: "bold",
    },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      3: { halign: "center", cellWidth: 14 },
      4: { halign: "right", cellWidth: 30 },
      5: { halign: "right", cellWidth: 32 },
    },
  });

  // Price Summary
  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  const summaryXLabel = 135;
  const summaryXVal = 196;

  doc.text("Subtotal:", summaryXLabel, finalY);
  doc.text(
    `Rs. ${(order.subtotal || 0).toLocaleString("en-IN")}`,
    summaryXVal,
    finalY,
    {
      align: "right",
    },
  );

  let currentY = finalY + 6;
  if (order.discount > 0) {
    doc.text("Discount / Savings:", summaryXLabel, currentY);
    doc.text(
      `- Rs. ${order.discount.toLocaleString("en-IN")}`,
      summaryXVal,
      currentY,
      {
        align: "right",
      },
    );
    currentY += 6;
  }

  doc.text("GST (18%):", summaryXLabel, currentY);
  doc.text(
    `Rs. ${(order.tax || 0).toLocaleString("en-IN")}`,
    summaryXVal,
    currentY,
    {
      align: "right",
    },
  );
  currentY += 6;

  doc.text("Shipping:", summaryXLabel, currentY);
  doc.text(
    order.shippingCharge === 0 ? "FREE" : `Rs. ${order.shippingCharge}`,
    summaryXVal,
    currentY,
    { align: "right" },
  );
  currentY += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Grand Total:", summaryXLabel, currentY);
  doc.text(
    `Rs. ${(order.totalAmount || 0).toLocaleString("en-IN")}`,
    summaryXVal,
    currentY,
    {
      align: "right",
    },
  );

  // Footer
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    "Thank you for choosing NUVORA Haute Horlogerie. This is a computer-generated invoice.",
    105,
    285,
    { align: "center" },
  );

  doc.save(`NUVORA-Invoice-${order.orderId}.pdf`);
};
