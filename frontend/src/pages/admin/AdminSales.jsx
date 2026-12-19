import { useState, useEffect } from "react";
import { BarChart3, Download, FileSpreadsheet, Calendar } from "lucide-react";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const FILTERS = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
  { key: "custom", label: "Custom Range" },
];

const AdminSales = () => {
  const [filter, setFilter] = useState("monthly");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalOrderAmount: 0,
    totalOfferDiscount: 0,
    totalCouponDiscount: 0,
    totalDeductions: 0,
    totalTax: 0,
  });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    if (filter === "custom" && (!dateFrom || !dateTo)) return;
    if (filter === "custom" && new Date(dateFrom) > new Date(dateTo)) {
      toast.error("From date cannot be after To date");
      return;
    }

    setLoading(true);
    try {
      const res = await api.get("/admin/sales-report", {
        params: { filter, dateFrom, dateTo },
      });
      if (res.data.success) {
        setSummary(res.data.summary);
        setOrders(res.data.orders || []);
      }
    } catch {
      toast.error("Failed to load sales report");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [filter, dateFrom, dateTo]);

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("NUVORA - Sales & Revenue Report", 14, 18);
    doc.setFontSize(10);
    doc.text(
      `Filter: ${filter.toUpperCase()} | Generated: ${new Date().toLocaleDateString("en-IN")}`,
      14,
      25,
    );
     doc.text(
      `Active Orders: ${summary.totalOrders}  |  Cancelled: ${summary.cancelledOrders || 0}  |  Returns: ${summary.returnedOrders || 0}`,
      14,
      31,
    );
    doc.text(
      `Total Sales: Rs.${summary.totalOrderAmount.toLocaleString("en-IN")}  |  Discounts: Rs.${summary.totalDeductions.toLocaleString("en-IN")}  |  Refunded: Rs.${(summary.totalRefunded || 0).toLocaleString("en-IN")}`,
      14,
      37,
    );

    autoTable(doc, {
      startY: 43,
      head: [
        [
          "Order ID",
          "Date",
          "Customer",
          "Payment",
          "Status",
          "Coupon Off",
          "Refunded",
          "Total (Rs.)",
        ],
      ],
      body: orders.map((o) => [
        o.orderId,
        new Date(o.createdAt).toLocaleDateString("en-IN"),
        o.user?.name || "Customer",
        o.paymentMethod,
        o.orderStatus,
        `Rs.${(o.couponDiscount || 0).toLocaleString("en-IN")}`,
        `Rs.${(o.refundedAmount || 0).toLocaleString("en-IN")}`,
        `Rs.${(o.totalAmount || 0).toLocaleString("en-IN")}`,
      ]),
    });
    doc.save(`NUVORA-Sales-Report-${filter}.pdf`);
  };
  const handleDownloadExcel = () => {
    try {
      const xlsxLib = XLSX?.utils ? XLSX : XLSX?.default;
      if (!xlsxLib?.utils) {
        toast.error("Excel library failed to load");
        return;
      }

      const rows = orders.map((o) => ({
        "Order ID": o.orderId,
        Date: new Date(o.createdAt).toLocaleDateString("en-IN"),
        Customer: o.user?.name || "Customer",
        "Payment Method": o.paymentMethod,
        "Payment Status": o.paymentStatus || "-",
        "Order Status": o.orderStatus,
        Subtotal: o.subtotal || 0,
        "Offer Savings": o.discount || 0,
        "Coupon Code": o.couponCode || "-",
        "Coupon Discount": o.couponDiscount || 0,
        "GST (18%)": o.tax || 0,
        Shipping: o.shippingCharge || 0,
        "Refunded Amount": o.refundedAmount || 0,
        "Final Total": o.totalAmount || 0,
      }));

      rows.push({
        "Order ID": "TOTAL",
        Date: "",
        Customer: `${summary.totalOrders || orders.length} Orders`,
        "Payment Method": "",
        "Payment Status": "",
        "Order Status": "",
        Subtotal: orders.reduce((s, o) => s + (o.subtotal || 0), 0),
        "Offer Savings": summary.totalOfferDiscount || 0,
        "Coupon Code": "-",
        "Coupon Discount": summary.totalCouponDiscount || 0,
        "GST (18%)": summary.totalTax || 0,
        Shipping: orders.reduce((s, o) => s + (o.shippingCharge || 0), 0),
        "Refunded Amount": orders.reduce(
          (s, o) => s + (o.refundedAmount || 0),
          0,
        ),
        "Final Total": summary.totalOrderAmount || 0,
      });

      const ws = xlsxLib.utils.json_to_sheet(rows);
      ws["!cols"] = [
        { wch: 18 },
        { wch: 14 },
        { wch: 22 },
        { wch: 16 },
        { wch: 15 },
        { wch: 18 },
        { wch: 12 },
        { wch: 14 },
        { wch: 14 },
        { wch: 16 },
        { wch: 12 },
        { wch: 10 },
        { wch: 16 },
        { wch: 14 },
      ];

      const wb = xlsxLib.utils.book_new();
      xlsxLib.utils.book_append_sheet(wb, ws, "Sales Report");

      const wbout = xlsxLib.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([new Uint8Array(wbout)], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `NUVORA-Sales-Report-${filter}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Excel report downloaded");
    } catch (error) {
      toast.error(error?.message || "Failed to download Excel report");
    }
  };
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 mb-1">
              Analytics
            </p>
            <h1 className="text-2xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider flex items-center gap-2">
              <BarChart3 size={22} className="text-[#FFE9B0]" /> Sales &amp;
              Revenue Report
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={orders.length === 0}
              className="luxury-btn-gold !py-2 !px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Download size={14} /> Download PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={orders.length === 0}
              className="luxury-btn-outline !py-2 !px-4 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <FileSpreadsheet size={14} /> Download Excel
            </button>
          </div>
        </div>

        <div className="luxury-panel p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
                  filter === f.key
                    ? "bg-[#FFE9B0] text-[#0B1713] border-[#FFE9B0]"
                    : "bg-[#121C18] text-[#D0C5AF] border-[#30463B]/60 hover:border-[#FFE9B0]/40"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filter === "custom" && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Calendar size={14} className="text-[#FFE9B0]" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="luxury-input-sm !py-1.5 text-xs"
              />
              <span className="text-[#D0C5AF]/60">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="luxury-input-sm !py-1.5 text-xs"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="luxury-panel p-5">
            <p className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Overall Sales Count
            </p>
            <p className="text-2xl font-bold text-white font-mono mt-1">
              {summary.totalOrders}
            </p>
          </div>
          <div className="luxury-panel p-5">
            <p className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Overall Order Amount
            </p>
            <p className="text-2xl font-bold text-[#FFE9B0] font-mono mt-1">
              ₹{summary.totalOrderAmount.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="luxury-panel p-5">
            <p className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Total Received Amount
            </p>
            <p className="text-2xl font-bold text-emerald-400 font-mono mt-1">
              ₹{(summary.totalReceivedAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="luxury-panel p-5">
            <p className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Offer Deductions
            </p>
            <p className="text-2xl font-bold text-amber-300 font-mono mt-1">
              ₹{summary.totalOfferDiscount.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="luxury-panel p-5">
            <p className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Coupon Deductions
            </p>
            <p className="text-2xl font-bold text-red-400 font-mono mt-1">
              ₹{summary.totalCouponDiscount.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="luxury-panel !p-0 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/70">
              Loading sales report...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/60">
              No sales records found for this period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#121C18] border-b border-[#30463B]/60 text-[10px] uppercase tracking-widest text-[#D0C5AF]/70">
                    <th className="py-3.5 px-4">Order ID</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Payment</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Coupon Off</th>
                    <th className="py-3.5 px-4 text-right">Order Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30463B]/40 text-xs">
                  {orders.map((o) => (
                    <tr
                      key={o._id}
                      className="hover:bg-[#172620]/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-[#FFE9B0] font-semibold">
                        {o.orderId}
                      </td>
                      <td className="py-3.5 px-4 text-[#D0C5AF]/80">
                        {new Date(o.createdAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-white">
                        {o.user?.name || "Customer"}
                      </td>
                      <td className="py-3.5 px-4 text-[#D0C5AF]">
                        {o.paymentMethod}
                      </td>
                      <td className="py-3.5 px-4 text-[#D0C5AF]">
                        {o.orderStatus}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-red-400">
                        - ₹{(o.couponDiscount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#FFE9B0]">
                        ₹{(o.totalAmount || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminSales;
