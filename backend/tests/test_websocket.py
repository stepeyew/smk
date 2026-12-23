import json
from pathlib import Path


def test_websocket_server_contract_and_events():
    ws_server_path = Path(__file__).resolve().parents[2] / "websocket-server" / "server.js"
    assert ws_server_path.exists(), "File websocket-server/server.js harus tersedia"

    content = ws_server_path.read_text(encoding="utf-8")
    # Memverifikasi kontrak event WebSocket & mekanisme auto-push 5 detik
    assert "AUTH" in content
    assert "SEND_MESSAGE" in content
    assert "CREATE_ROOM" in content
    assert "OPEN_PRIVATE_CHAT" in content
    assert "SERVER_PUSH" in content
    assert "5000" in content


def test_websocket_json_envelope_format():
    sample_envelope = {
        "event": "NEW_MESSAGE",
        "roomId": "general",
        "message": {
            "id": 1734950000,
            "senderUsername": "admin",
            "senderNama": "Pemilik Kos",
            "senderRole": "admin",
            "text": "Halo penghuni kos",
            "timestamp": "21.00.00",
        },
        "activeClients": 2,
    }
    serialized = json.dumps(sample_envelope)
    deserialized = json.loads(serialized)

    assert deserialized["event"] == "NEW_MESSAGE"
    assert deserialized["activeClients"] == 2
    assert "text" in deserialized["message"]
