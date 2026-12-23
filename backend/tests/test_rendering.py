from pathlib import Path


def test_ssr_and_csr_pages_exist():
    pages_dir = Path(__file__).resolve().parents[2] / "frontend" / "src" / "pages"
    ssr_file = pages_dir / "ssr.js"
    csr_file = pages_dir / "csr.js"

    assert ssr_file.exists(), "Halaman SSR (/ssr) harus tersedia"
    assert csr_file.exists(), "Halaman CSR (/csr) harus tersedia"

    ssr_code = ssr_file.read_text(encoding="utf-8")
    csr_code = csr_file.read_text(encoding="utf-8")

    # Pastikan /ssr memakai getServerSideProps dan /csr memakai useEffect
    assert "getServerSideProps" in ssr_code
    assert "useEffect" in csr_code
