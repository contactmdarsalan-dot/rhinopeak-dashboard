import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:path_provider/path_provider.dart';
import 'package:open_file/open_file.dart';

class ShareService {
  Future<void> sharePdf(File pdfFile) async {
    try {
      await Share.shareXFiles(
        [XFile(pdfFile.path)],
        text: 'Invoice from RhinoKhata Business',
      );
    } catch (error) {
      debugPrint('SHARE PDF ERROR: $error');
      rethrow;
    }
  }

  Future<void> shareOnWhatsApp(File pdfFile) async {
    try {
      await Share.shareXFiles(
        [XFile(pdfFile.path)],
        text: 'Invoice from RhinoKhata Business',
      );
    } catch (error) {
      debugPrint('WHATSAPP SHARE ERROR: $error');
      rethrow;
    }
  }

  Future<bool> openWhatsAppLink({
    required String phone,
    required String message,
  }) async {
    final encoded = Uri.encodeComponent(message);
    final uri = Uri.parse('https://wa.me/$phone?text=$encoded');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
      return true;
    }
    return false;
  }

  Future<void> openPdfFile(File pdfFile) async {
    await OpenFile.open(pdfFile.path);
  }

  Future<File> copyToDownloads(File source, String fileName) async {
    final dir = await getApplicationDocumentsDirectory();
    final copy = File('${dir.path}/$fileName');
    await source.copy(copy.path);
    return copy;
  }
}
