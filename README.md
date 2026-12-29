# 스트레칭 신경·근육 보기

스트레칭 영상이나 카메라 화면에서 다리 각도를 재고, 신경과 근육이 당겨지는 정도를 색과 그래프로 보여 주는 페이지입니다.
영상은 보는 사람의 기기 안에서만 분석됩니다. **교육용이며 진단 도구가 아님.**

- `index.html`: 화면 (운동 구분·경고·횟수, 자동 캡처, 운동 기록 포함)
- `rules.js`: 신경·근육 규칙과 위험 신호 목록
- `pose/`: 관절을 찾는 부분. 상체가 안 보여도 다리만으로 찾습니다.
  - `rtmpose.onnx`: OpenMMLab RTMPose-s Halpe26 모델 (Apache License 2.0, https://github.com/open-mmlab/mmpose)
  - `ort*`: ONNX Runtime Web 1.31.1 (MIT License, Copyright Microsoft Corporation, https://github.com/microsoft/onnxruntime)
