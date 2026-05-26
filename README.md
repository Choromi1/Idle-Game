# 달빛 토끼단

GitHub Pages에 그대로 올릴 수 있는 정적 웹 방치형 전투 RPG 샘플입니다.

## 실행

1. 압축을 풉니다.
2. GitHub 저장소 루트에 `index.html`, `style.css`, `game.js`, `assets/`를 올립니다.
3. GitHub 저장소의 **Settings → Pages → Branch: main / root**를 선택합니다.

로컬에서 확인하려면 폴더를 열고 `index.html`을 브라우저로 실행해도 됩니다.

## 주요 기능

- 클릭 공격 없는 자동 전투
- 움직이는 캐릭터, 몬스터, 배경, 데미지 숫자, 파티클 연출
- 3종 액티브 스킬과 자동 사용 토글
- 스테이지 진행과 10스테이지마다 보스전
- 골드 성장 강화
- 초반 비용을 낮춘 월석 장비 소환, 등급, 중복 성장
- 반복 임무 보상
- 자동 저장, 오프라인 보상
- 세이브 내보내기 / 가져오기

## 외부 리소스

- Google Fonts: Jua, Gowun Dodum
- canvas-confetti CDN: 보스 처치/레벨업 축하 효과

현재 캐릭터와 몬스터는 `assets/` 폴더의 로컬 SVG로 구성되어 있습니다. PNG 스프라이트나 외부 에셋으로 바꾸려면 같은 파일명으로 교체하거나, `game.js`의 `ENEMIES`, `BOSSES`, `GEAR_SLOTS` 이미지 경로를 변경하면 됩니다.

Kenney 같은 CC0 에셋을 사용하면 라이선스 부담 없이 프로토타입 외형을 빠르게 갈아끼우기 좋습니다.

## 밸런스 수정 위치

- 몬스터 체력/공격력: `game.js`의 `makeEnemy()`
- 초반 성장 허들: `UPGRADE_DEFS`, `SKILL_DEFS`, `killEnemy()` 보상식
- 성장 비용: `UPGRADE_DEFS`, `SKILL_DEFS`
- 장비 등급 확률: `RARITIES`
- 오프라인 보상: `applyOfflineReward()`

## 주의

상업 출시 수준의 완성 게임은 아니고, GitHub Pages용 프로토타입입니다. 이번 버전은 클리커 조작을 제거하고 1~20스테이지 구간을 더 부드럽게 조정했습니다. 이후 추가하면 좋은 요소는 다음과 같습니다.

- 실제 스프라이트 애니메이션 시트
- 사운드 이펙트
- 보스별 패턴
- 장비 인벤토리와 도감
- 환생/초월 성장
