// Babylon.js réduit à ce que les salles utilisent. Importer '@babylonjs/core' embarquerait tout le moteur (7 Mo).
// Une classe de plus ? L'ajouter ici, jamais '@babylonjs/core' directement. Le casque VR est à part : babylon-xr.js.
export { Engine } from '@babylonjs/core/Engines/engine.js';
export { Constants } from '@babylonjs/core/Engines/constants.js';
export { Scene } from '@babylonjs/core/scene.js';
export { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera.js';
export { PointerEventTypes } from '@babylonjs/core/Events/pointerEvents.js';
export { Ray } from '@babylonjs/core/Culling/ray.js';
export { Vector3, Quaternion, Matrix } from '@babylonjs/core/Maths/math.vector.js';
export { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
export { Plane } from '@babylonjs/core/Maths/math.plane.js';
export { Curve3 } from '@babylonjs/core/Maths/math.path.js';
export { SphericalPolynomial } from '@babylonjs/core/Maths/sphericalPolynomial.js';
export { CubeMapToSphericalPolynomialTools } from '@babylonjs/core/Misc/HighDynamicRange/cubemapToSphericalPolynomial.js';
export { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
export { Mesh } from '@babylonjs/core/Meshes/mesh.js';
export { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
export { Material } from '@babylonjs/core/Materials/material.js';
export { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial.js';
export { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
export { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration.js';
export { Texture } from '@babylonjs/core/Materials/Textures/texture.js';
export { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
export { HDRFiltering } from '@babylonjs/core/Materials/Textures/Filtering/hdrFiltering.js';
export { ReflectionProbe } from '@babylonjs/core/Probes/reflectionProbe.js';
export { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
export { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
export { PointLight } from '@babylonjs/core/Lights/pointLight.js';
export { SpotLight } from '@babylonjs/core/Lights/spotLight.js';
export { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js';
export { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline.js';
export { SSAO2RenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/ssao2RenderingPipeline.js';

import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateCapsule } from '@babylonjs/core/Meshes/Builders/capsuleBuilder.js';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder.js';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder.js';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import { CreateTube } from '@babylonjs/core/Meshes/Builders/tubeBuilder.js';
import { ExtrudePolygon } from '@babylonjs/core/Meshes/Builders/polygonBuilder.js';
import '@babylonjs/core/Meshes/Builders/cylinderBuilder.js'; // VertexData.CreateCylinder
export const MeshBuilder = { CreateBox, CreateCapsule, CreateGround, CreatePlane, CreateSphere, CreateTube, ExtrudePolygon };

// Fonctions greffées sur le moteur et la scène : sans elles, rien ne s'affiche ou un effet manque, parfois sans message d'erreur
import '@babylonjs/core/Meshes/instancedMesh.js'; // vis du boîtier
import '@babylonjs/core/Meshes/thinInstanceMesh.js'; // les 20 tables et leurs PC (copies.js)
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture.js';
import '@babylonjs/core/Engines/Extensions/engine.multiRender.js';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js';
import '@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent.js';
import '@babylonjs/core/Rendering/prePassRendererSceneComponent.js';
import '@babylonjs/core/Rendering/geometryBufferRendererSceneComponent.js';
import '@babylonjs/core/Rendering/depthRendererSceneComponent.js';
import '@babylonjs/core/Rendering/outlineRenderer.js'; // renderOverlay : surbrillance au survol

// Shaders toujours utilisés : dans le même fichier, sinon chacun part en requête séparée une fois la salle construite
import '@babylonjs/core/Shaders/pbr.vertex.js';
import '@babylonjs/core/Shaders/pbr.fragment.js';
import '@babylonjs/core/Shaders/shadowMap.vertex.js';
import '@babylonjs/core/Shaders/shadowMap.fragment.js';
import '@babylonjs/core/Shaders/postprocess.vertex.js';
import '@babylonjs/core/Shaders/hdrFiltering.vertex.js';
import '@babylonjs/core/Shaders/hdrFiltering.fragment.js';
import '@babylonjs/core/Shaders/outline.vertex.js';
import '@babylonjs/core/Shaders/outline.fragment.js';
import '@babylonjs/core/Shaders/depthBoxBlur.fragment.js';
import '@babylonjs/core/Shaders/rgbdDecode.fragment.js';
import '@babylonjs/core/Shaders/kernelBlur.vertex.js';
import '@babylonjs/core/Shaders/kernelBlur.fragment.js';
import '@babylonjs/core/Shaders/pass.fragment.js';
import '@babylonjs/core/Shaders/imageProcessing.fragment.js';
import '@babylonjs/core/Shaders/sharpen.fragment.js';
import '@babylonjs/core/Shaders/extractHighlights.fragment.js';
import '@babylonjs/core/Shaders/bloomMerge.fragment.js';
import '@babylonjs/core/Shaders/circleOfConfusion.fragment.js';
import '@babylonjs/core/Shaders/depthOfFieldMerge.fragment.js';
import '@babylonjs/core/Shaders/chromaticAberration.fragment.js';
import '@babylonjs/core/Shaders/grain.fragment.js';
import '@babylonjs/core/Shaders/geometry.vertex.js';
import '@babylonjs/core/Shaders/geometry.fragment.js';
import '@babylonjs/core/Shaders/ssao2.fragment.js';
import '@babylonjs/core/Shaders/ssaoCombine.fragment.js';
import '@babylonjs/core/Shaders/ShadersInclude/shadowMapFragmentSoftTransparentShadow.js';
