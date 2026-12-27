// Nur diese Teile von Three.js braucht die Website.
export {
  WebGLRenderer, Scene, Group, Mesh, Object3D, InstancedMesh, Sprite,
  BoxGeometry, PlaneGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, ExtrudeGeometry, LatheGeometry, Shape,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, SpriteMaterial, CanvasTexture, TextureLoader, RepeatWrapping,
  OrthographicCamera, PerspectiveCamera,
  DirectionalLight, HemisphereLight, PointLight,
  Color, Vector2, Vector3, Raycaster, PCFShadowMap, NeutralToneMapping, ACESFilmicToneMapping, PCFSoftShadowMap, SRGBColorSpace, AdditiveBlending, DoubleSide, PMREMGenerator,
} from 'three';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
