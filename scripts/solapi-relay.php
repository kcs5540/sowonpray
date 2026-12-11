<?php
/**
 * 제주 소원사 / 제주AI파트너 솔라피(Solapi) SMS 고정 IP 중계 스크립트
 * - 닷홈(dothome.co.kr) 웹호스팅의 html/ 폴더에 업로드하세요.
 * - 호출 주소 예: http://csjeju.dothome.co.kr/solapi-relay.php
 * - 보안: RELAY_SECRET이 일치하는 POST 요청만 솔라피로 전달합니다.
 */

header('Content-Type: application/json; charset=utf-8');

// Vercel 환경변수 SOLAPI_SMS_RELAY_SECRET 과 동일하게 맞추세요.
$RELAY_SECRET = 'sowonsa-hook-2026';

// 브라우저로 GET 접속 시 동작 및 서버 IP 확인용 응답
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    echo json_encode(array(
        'ok' => true,
        'service' => 'solapi-sms-relay',
        'server_ip' => isset($_SERVER['SERVER_ADDR']) ? $_SERVER['SERVER_ADDR'] : '',
        'curl_enabled' => function_exists('curl_init')
    ));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(array('ok' => false, 'error' => 'Method Not Allowed'));
    exit;
}

$incomingSecret = isset($_SERVER['HTTP_X_RELAY_SECRET']) ? trim($_SERVER['HTTP_X_RELAY_SECRET']) : '';
if ($RELAY_SECRET !== '' && $incomingSecret !== $RELAY_SECRET) {
    http_response_code(401);
    echo json_encode(array('ok' => false, 'error' => 'Unauthorized relay secret'));
    exit;
}

$rawBody = file_get_contents('php://input');
$data = json_decode($rawBody, true);

if (!is_array($data) || empty($data['authHeader']) || empty($data['messages'])) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'Invalid payload'));
    exit;
}

if (!function_exists('curl_init')) {
    http_response_code(500);
    echo json_encode(array('ok' => false, 'error' => 'PHP cURL extension is not enabled'));
    exit;
}

$payload = json_encode(array('messages' => $data['messages']));

$ch = curl_init('https://api.solapi.com/messages/v4/send-many');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
curl_setopt($ch, CURLOPT_HTTPHEADER, array(
    'Authorization: ' . $data['authHeader'],
    'Content-Type: application/json'
));

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($response === false) {
    http_response_code(502);
    echo json_encode(array('ok' => false, 'error' => 'cURL error: ' . $curlErr));
    exit;
}

http_response_code($httpCode ? $httpCode : 200);
echo $response;
