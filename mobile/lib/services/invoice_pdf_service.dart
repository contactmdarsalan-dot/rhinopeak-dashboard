import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/services.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:path_provider/path_provider.dart';
import '../shared/models/rhino_models.dart';

class InvoicePdfService {
  Future<File> generateInvoice({
    required Sale sale,
    required String businessName,
    required String currency,
    required String invoicePrefix,
  }) async {
    final pdf = pw.Document();

    pdf.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(40),
        build: (context) => [
          _buildHeader(businessName, sale, invoicePrefix),
          pw.SizedBox(height: 20),
          _buildCustomerInfo(sale),
          pw.SizedBox(height: 20),
          _buildItemsTable(sale, currency),
          pw.SizedBox(height: 20),
          _buildSummary(sale, currency),
          pw.SizedBox(height: 30),
          _buildFooter(),
        ],
      ),
    );

    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/invoice_${sale.id}.pdf');
    await file.writeAsBytes(await pdf.save());
    return file;
  }

  Future<Uint8List> generateInvoiceBytes({
    required Sale sale,
    required String businessName,
    required String currency,
    required String invoicePrefix,
  }) async {
    final pdf = pw.Document();

    pdf.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(40),
        build: (context) => [
          _buildHeader(businessName, sale, invoicePrefix),
          pw.SizedBox(height: 20),
          _buildCustomerInfo(sale),
          pw.SizedBox(height: 20),
          _buildItemsTable(sale, currency),
          pw.SizedBox(height: 20),
          _buildSummary(sale, currency),
          pw.SizedBox(height: 30),
          _buildFooter(),
        ],
      ),
    );

    return pdf.save();
  }

  pw.Widget _buildHeader(
    String businessName,
    Sale sale,
    String invoicePrefix,
  ) {
    return pw.Row(
      mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
      children: [
        pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.start,
          children: [
            pw.Text(
              businessName,
              style: pw.TextStyle(
                fontSize: 24,
                fontWeight: pw.FontWeight.bold,
                color: PdfColors.green800,
              ),
            ),
            pw.SizedBox(height: 4),
            pw.Text(
              'Invoice #${invoicePrefix}${sale.id}',
              style: pw.TextStyle(
                fontSize: 16,
                fontWeight: pw.FontWeight.bold,
              ),
            ),
          ],
        ),
        pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.end,
          children: [
            pw.Text(
              'Date: ${sale.date}',
              style: pw.TextStyle(fontSize: 11, color: PdfColors.grey),
            ),
            pw.Text(
              'Status: ${sale.status}',
              style: pw.TextStyle(
                fontSize: 11,
                color: sale.status == 'Completed'
                    ? PdfColors.green700
                    : PdfColors.orange700,
              ),
            ),
          ],
        ),
      ],
    );
  }

  pw.Widget _buildCustomerInfo(Sale sale) {
    return pw.Container(
      padding: const pw.EdgeInsets.all(16),
      decoration: pw.BoxDecoration(
        border: pw.Border.all(color: PdfColors.grey300),
        borderRadius: pw.BorderRadius.all(pw.Radius.circular(8)),
      ),
      child: pw.Row(
        children: [
          pw.Text(
            'Customer: ',
            style: pw.TextStyle(
              fontWeight: pw.FontWeight.bold,
              fontSize: 12,
            ),
          ),
          pw.Text(sale.customer, style: pw.TextStyle(fontSize: 12)),
          pw.SizedBox(width: 40),
          pw.Text(
            'Payment: ',
            style: pw.TextStyle(
              fontWeight: pw.FontWeight.bold,
              fontSize: 12,
            ),
          ),
          pw.Text(sale.payment, style: pw.TextStyle(fontSize: 12)),
        ],
      ),
    );
  }

  pw.Widget _buildItemsTable(Sale sale, String currency) {
    const headers = ['Item', 'Qty', 'Price', 'Total'];
    final products = sale.products.split(',').map((p) => p.trim()).toList();
    final rows = products.map((product) {
      final match = RegExp(r'^(.+?)\s+x\s+([0-9.,]+)').firstMatch(product);
      final name = match?.group(1)?.trim() ?? product;
      final qty = match?.group(2) ?? '1';
      return [name, qty, '', ''];
    }).toList();

    return pw.Table.fromTextArray(
      headerStyle: pw.TextStyle(
        fontWeight: pw.FontWeight.bold,
        fontSize: 10,
        color: PdfColors.white,
      ),
      headerDecoration: const pw.BoxDecoration(
        color: PdfColors.green800,
        borderRadius: pw.BorderRadius.only(
          topLeft: pw.Radius.circular(6),
          topRight: pw.Radius.circular(6),
        ),
      ),
      cellStyle: const pw.TextStyle(fontSize: 10),
      rowDecoration: const pw.BoxDecoration(
        border: pw.Border(
          bottom: pw.BorderSide(color: PdfColors.grey300, width: 0.5),
        ),
      ),
      headers: headers,
      data: rows,
      columnWidths: {
        0: const pw.FlexColumnWidth(3),
        1: const pw.FlexColumnWidth(1),
        2: const pw.FlexColumnWidth(1.5),
        3: const pw.FlexColumnWidth(1.5),
      },
    );
  }

  pw.Widget _buildSummary(Sale sale, String currency) {
    return pw.Container(
      alignment: pw.Alignment.centerRight,
      child: pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.end,
        children: [
          pw.Row(
            mainAxisSize: pw.MainAxisSize.min,
            children: [
              pw.SizedBox(
                width: 120,
                child: pw.Text(
                  'Total Amount:',
                  style: pw.TextStyle(
                    fontWeight: pw.FontWeight.bold,
                    fontSize: 14,
                  ),
                ),
              ),
              pw.SizedBox(
                width: 100,
                child: pw.Text(
                  '$currency ${sale.amount.toStringAsFixed(2)}',
                  style: pw.TextStyle(
                    fontWeight: pw.FontWeight.bold,
                    fontSize: 14,
                    color: PdfColors.green800,
                  ),
                ),
              ),
            ],
          ),
          pw.SizedBox(height: 4),
          pw.Row(
            mainAxisSize: pw.MainAxisSize.min,
            children: [
              pw.SizedBox(
                width: 120,
                child: pw.Text(
                  'Payment:',
                  style: const pw.TextStyle(fontSize: 12, color: PdfColors.grey),
                ),
              ),
              pw.SizedBox(
                width: 100,
                child: pw.Text(
                  sale.payment,
                  style: const pw.TextStyle(fontSize: 12, color: PdfColors.grey),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  pw.Widget _buildFooter() {
    return pw.Column(
      children: [
        pw.Divider(color: PdfColors.grey300),
        pw.SizedBox(height: 8),
        pw.Text(
          'Generated by RhinoKhata Business Dashboard',
          style: const pw.TextStyle(
            fontSize: 9,
            color: PdfColors.grey,
          ),
        ),
      ],
    );
  }
}
