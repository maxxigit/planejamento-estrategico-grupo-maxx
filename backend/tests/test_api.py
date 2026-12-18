import uuid
from fastapi.testclient import TestClient
from app.main import app


def test_full_api_lifecycle():
    with TestClient(app) as client:
        # 1. Health
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

        # 2. Register user + 2 companies of the group + plans
        email = f"gestor.{uuid.uuid4().hex[:8]}@grupomaxx.com.br"
        reg = client.post("/api/auth/register", json={
            "name": "Gestor Maxx",
            "company_name": "Grupo Maxx Industrial",
            "second_company_name": "Grupo Maxx Serviços",
            "email": email,
            "password": "senha1234",
            "plan_year": 2027,
        })
        assert reg.status_code == 200, reg.text
        token = reg.json()["access_token"]
        plan_id = reg.json()["default_plan_id"]
        headers = {"Authorization": f"Bearer {token}"}

        # Verify both companies exist under the same login/filter
        me = client.get("/api/auth/me", headers=headers)
        assert me.status_code == 200
        assert len(me.json()["companies"]) == 2

        # 3. Get plan
        p = client.get(f"/api/plans/{plan_id}", headers=headers)
        assert p.status_code == 200
        stage00 = p.json()["stage_data"]["stage_00"]
        stage00["revenue_base"] = 1200000.0
        stage00["contribution_margin_pct"] = 50.0
        stage00["ebitda_base"] = 240000.0

        # 4. Save Stage 00 and complete
        s0 = client.put(
            f"/api/plans/{plan_id}/stages/0",
            headers=headers,
            json={"data": stage00, "mark_completed": True},
        )
        assert s0.status_code == 200
        assert 0 in s0.json()["completed_stages"]

        # 5. Suggest scenarios & lock budget
        sug = client.post(f"/api/plans/{plan_id}/suggest-scenarios", headers=headers)
        assert sug.status_code == 200
        assert sug.json()["computed"]["stage_04"]["scenarios"]["base"]["revenue_target"] > 1200000.0

        lck = client.post(f"/api/plans/{plan_id}/lock-budget", headers=headers)
        assert lck.status_code == 200
        assert lck.json()["budget_locked"] is True

        # 6. Exports (Excel + PDF)
        ex = client.get(f"/api/plans/{plan_id}/export/excel", headers=headers)
        assert ex.status_code == 200
        assert ex.content[:2] == b"PK"

        pd = client.get(f"/api/plans/{plan_id}/export/pdf", headers=headers)
        assert pd.status_code == 200
        assert pd.content[:4] == b"%PDF"

        # 7. Pluggable AI (offline glossary & critique)
        ai_q = client.post("/api/ai/ask", headers=headers, json={"plan_id": plan_id, "question": "O que é EBITDA?"})
        assert ai_q.status_code == 200
        assert "EBITDA" in ai_q.json()["answer"]

        ai_c = client.post("/api/ai/critique", headers=headers, json={"plan_id": plan_id})
        assert ai_c.status_code == 200
        assert "strong_points" in ai_c.json()
