# 급여 가계부

급여를 적고, 그 돈을 지출 항목에 나눠 담는 간단한 가계부입니다. 폰에 앱으로 설치할 수 있습니다(PWA).

- 맨 위에 급여를 적고, 아래 지출에 항목과 폴더를 자유롭게 추가합니다.
- 폴더 금액은 안에 든 항목(하위 폴더 포함)의 합입니다.
- 맨 아래에 **남은 금액**(= 급여 − 모든 지출의 합)이 자동으로 계산됩니다.
- 항목 옆 ⤓ 버튼을 누르면 남은 금액이 그 항목에 전부 들어갑니다. 남은 금액이 음수이면 그만큼 빠집니다.
- 음수도 지원합니다. 금액 칸에서 `-`를 누르면 부호가 바뀝니다.
- 왼쪽 ⠿ 손잡이를 끌어서 순서를 바꾸고, 폴더 위에 놓으면 폴더 안으로, 폴더 밖에 놓으면 밖으로 옮겨집니다.
- 🗑 버튼으로 바로 삭제합니다(폴더는 안의 항목까지). 삭제와 남은 금액 반영은 알림의 “되돌리기”로 취소할 수 있습니다.
- 데이터는 브라우저(localStorage)에만 저장됩니다. 오른쪽 위 ⋯ 메뉴에서 백업 파일로 내보내거나 불러올 수 있습니다.

## 폰에 설치

- **Android (Chrome)**: 페이지를 연 뒤 메뉴 → “앱 설치” 또는 “홈 화면에 추가”
- **iPhone (Safari)**: 공유 버튼 → “홈 화면에 추가”

한 번 열고 나면 오프라인에서도 열립니다. 새 버전을 배포하면 다음에 열 때 적용됩니다.

## 개발

[nub](https://nubjs.com)을 씁니다.

```sh
nub install      # 의존성 설치
nub run dev      # 개발 서버
nub run check    # 타입 검사 (svelte-check + tsc)
nub run build    # dist/ 로 빌드
nub run preview  # 빌드 결과 미리보기 (서비스 워커 포함)
```

Vite + Svelte 5 + TypeScript. 서비스 워커는 `src/service-worker.js`를 템플릿으로, 빌드할 때 `vite.config.ts`가 캐시할 파일 목록과 버전을 채워 `dist/sw.js`로 만듭니다.

## 배포 (GitHub Pages)

`main`에 push하면 `.github/workflows/deploy.yml`이 빌드해서 GitHub Pages에 올립니다.
처음 한 번은 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿔야 합니다.
`base: './'`로 빌드하므로 저장소 이름이 무엇이든 `https://<user>.github.io/<repo>/` 에서 동작합니다.
