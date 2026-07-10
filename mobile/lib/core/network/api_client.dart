import 'package:dio/dio.dart';

import '../config/app_config.dart';
import '../storage/token_store.dart';

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient(this._tokenStore)
    : _dio = Dio(
        BaseOptions(
          baseUrl: AppConfig.apiBaseUrl,
          connectTimeout: const Duration(seconds: 12),
          receiveTimeout: const Duration(seconds: 20),
          headers: const {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
        ),
      ) {
    _dio.interceptors.addAll([
      _AuthInterceptor(_tokenStore),
      LogInterceptor(
        request: true,
        requestHeader: true,
        requestBody: true,
        responseHeader: true,
        responseBody: true,
        error: true,
      ),
      _RetryInterceptor(_dio, _tokenStore),
      _ErrorInterceptor(),
    ]);
  }

  final TokenStore _tokenStore;
  final Dio _dio;

  Future<Map<String, dynamic>> get(String path, {bool auth = true}) {
    return request('GET', path, auth: auth);
  }

  Future<Map<String, dynamic>> post(
    String path, {
    Map<String, dynamic>? data,
    bool auth = true,
  }) {
    return request('POST', path, data: data, auth: auth);
  }

  Future<Map<String, dynamic>> patch(
    String path, {
    Map<String, dynamic>? data,
    bool auth = true,
  }) {
    return request('PATCH', path, data: data, auth: auth);
  }

  Future<Map<String, dynamic>> delete(
    String path, {
    Map<String, dynamic>? data,
    bool auth = true,
  }) {
    return request('DELETE', path, data: data, auth: auth);
  }

  Future<Map<String, dynamic>> request(
    String method,
    String path, {
    Map<String, dynamic>? data,
    bool auth = true,
  }) async {
    try {
      final response = await _dio.request<Map<String, dynamic>>(
        path,
        data: data,
        options: Options(
          method: method,
          extra: <String, dynamic>{'noAuth': !auth},
        ),
      );
      return response.data ?? <String, dynamic>{};
    } on DioException catch (error) {
      if (error.error is ApiException) rethrow;
      throw ApiException(
        error.message ?? 'Request failed.',
        statusCode: error.response?.statusCode,
      );
    }
  }
}

class _AuthInterceptor extends Interceptor {
  _AuthInterceptor(this._tokenStore);

  final TokenStore _tokenStore;

  @override
  void onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (options.extra['noAuth'] == true) {
      return handler.next(options);
    }
    try {
      final tokens = await _tokenStore.read();
      if (tokens != null && tokens.accessToken.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer ${tokens.accessToken}';
      }
    } catch (_) {
      // Token read failed; proceed without auth
    }
    handler.next(options);
  }
}

class _RetryInterceptor extends Interceptor {
  _RetryInterceptor(this._dio, this._tokenStore);

  final Dio _dio;
  final TokenStore _tokenStore;

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode != 401) {
      return handler.next(err);
    }
    if (err.requestOptions.extra['noAuth'] == true) {
      return handler.next(err);
    }
    try {
      final tokens = await _tokenStore.read();
      if (tokens == null || tokens.refreshToken.isEmpty) {
        return handler.next(err);
      }
      final response = await _dio.post<Map<String, dynamic>>(
        '/auth/refresh',
        data: {'refreshToken': tokens.refreshToken},
        options: Options(
          headers: {'Content-Type': 'application/json'},
          extra: <String, dynamic>{'noAuth': true},
        ),
      );
      final session = response.data?['session'];
      if (session is! Map<String, dynamic>) {
        return handler.next(err);
      }
      final next = SessionTokens.fromJson(session);
      if (!next.isValid) {
        return handler.next(err);
      }
      await _tokenStore.save(next);
      // Retry original request with fresh token
      final retryOptions = err.requestOptions;
      retryOptions.headers.remove('Authorization');
      final retryResponse = await _dio.fetch<Map<String, dynamic>>(
        retryOptions,
      );
      return handler.resolve(retryResponse);
    } catch (_) {
      await _tokenStore.clear();
      return handler.next(err);
    }
  }
}

class _ErrorInterceptor extends Interceptor {
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    final responseData = err.response?.data;
    String message = 'Request failed.';
    final statusCode = err.response?.statusCode;

    if (responseData is Map) {
      if (responseData.containsKey('error')) {
        message = responseData['error']?.toString() ?? message;
      } else if (responseData.containsKey('detail')) {
        message = responseData['detail']?.toString() ?? message;
      } else if (responseData.containsKey('message')) {
        message = responseData['message']?.toString() ?? message;
      } else {
        final parts = <String>[];
        responseData.forEach((key, val) {
          if (val is List) {
            parts.add('$key: ${val.join(", ")}');
          } else if (val != null) {
            parts.add('$key: $val');
          }
        });
        if (parts.isNotEmpty) {
          message = parts.join('\n');
        }
      }
    } else if (responseData is String) {
      final trimmed = responseData.trim();
      if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
        message = err.response?.statusMessage ?? err.message ?? message;
      } else if (trimmed.isNotEmpty) {
        message = trimmed;
      } else {
        message = err.message ?? message;
      }
    } else {
      message = err.message ?? message;
    }

    handler.reject(
      DioException(
        requestOptions: err.requestOptions,
        response: err.response,
        error: ApiException(message, statusCode: statusCode),
        type: err.type,
        message: message,
      ),
    );
  }
}
