/* ==========================================================================
   models/model-library.js  —  ROBOT DREAM custom model loader
   --------------------------------------------------------------------------
   A tiny reusable layer on top of THREE.GLTFLoader that lets you drop Blender
   .glb files into the /models/ folder and use them in the game.

   It is a classic script (no modules) so it works with the existing
   global `THREE` build. Load it AFTER three.min.js and GLTFLoader.js:

       <script src="lib/three.min.js"></script>
       <script src="lib/GLTFLoader.js"></script>
       <script src="models/model-library.js"></script>

   WHAT IT DOES
     • loads each .glb only ONCE and caches it (fast, low memory)
     • hands out cheap clones of the cached model for every instance
     • keeps the model's own materials, textures and animation clips
     • auto-scales a model to a size you ask for (models exported from Blender
       are often tiny or huge, so guessing a scale by hand is painful)
     • reports load failures in the console with a helpful hint
       (and the game simply keeps using its primitive placeholder)

   HOW TO USE IT
     1. Drop your file in /models/, e.g. models/tree.glb
     2. Add an entry to MODEL_CONFIG below:
            tree: { url: 'models/tree.glb', fitHeight: 3 }
     3. Ask for it in game.js:
            const tree = ModelLibrary.clone('tree');
            tree.position.set(5, 0, -3);
            scene.add(tree);
   ========================================================================== */

(function (global) {
  'use strict';

  /* ======================================================================
     1. MODEL CONFIG  —  the only part you normally need to edit
     ----------------------------------------------------------------------
     Every entry supports these settings (all optional except `url`):

       url             path to the .glb, relative to index.html
       enabled         false = skip this model and keep the primitive.
                       Handy for quickly switching a model off.
       scale           exact scale factor. Use this when you already know it.
       fitHeight       OR auto-scale so the model is this many units tall.
                       (Ignored if `scale` is set.)
       fitRadius       OR auto-scale so the model fits in this X/Z radius.
       rotationDeg     { x, y, z } rotation in DEGREES (Blender-friendly).
       yOffset         shift the model up/down after fitting (units).
       anchor          'center' = model centre sits on the pivot (default)
                       'bottom' = model base sits on the pivot (good for props)
       castShadow      true = the model casts a shadow
       receiveShadow   true = the model receives shadows
       useAnimations   true = play the model's first animation clip, if any
       unique          true = every instance gets its own fresh copy.
                       Needed for skinned (rigged) models that animate
                       independently; leave false to share geometry (faster).
       collide         true (radius 1) or a number = add a round obstacle so the
                       player cannot walk through it. Used by spawnModel().
       interactive     true = register a "press E" interaction. Used by
                       spawnModel() together with label/action below.
       materialOverrides  { metalness: 0.2, roughness: 0.8 } etc. Patched onto
                       a COPY of the model's material (originals untouched).
       tint            0x66ccff = multiply the material colour (tints the texture)
       glow            0x66ccff = add an emissive glow in this colour
       glowIntensity   strength of the glow (default 0.8)
     ====================================================================== */

  const MODEL_CONFIG = {

    // ---- The first test model: a crystal from Blender/iPoly3D -----------
    // The original primitive crystal is about 1.8 units tall, so we fit the
    // GLB to roughly the same height. `placeCrystal()` passes a per-instance
    // fitHeight so the small/large crystals on the islands stay varied.
    crystal: {
      url: 'models/Crystal by iPoly3D - WzWPKHFMkL.glb',
      enabled: true,
      fitHeight: 1.75,
      rotationDeg: { x: 0, y: 0, z: 0 },
      yOffset: 0,
      anchor: 'center',
      castShadow: true,
      receiveShadow: false,
      useAnimations: true,
      unique: false
      // Material is used exactly as exported. Two things you may want to tweak:
      //   • if the crystal looks too see-through, force the material solid:
      //       materialOverrides: { transparent: false, depthWrite: true }
      //   • if you want it to glow like the old cones:
      //       glow: 0x66ccff, glowIntensity: 0.45
    },

    // ---- The player robot: a rigged model with idle/walk/interact clips ---
    // Its animations are driven by game.js (so the right clip can follow the
    // player's state), which is why useAnimations is false here. The model is
    // 1.0 units tall with its origin in the MIDDLE of the body, so
    // anchor:'bottom' drops its feet exactly onto the ground.
    robot: {
      url: 'models/robot.glb',
      enabled: true,
      fitHeight: 2.7,             // the old box robot was about this tall
      anchor: 'bottom',
      rotationDeg: { x: 0, y: 180, z: 0 },   // model faces +Z; the game faces -Z
      yOffset: 0,
      castShadow: true,
      receiveShadow: false,
      useAnimations: false,       // game.js runs its own AnimationMixer
      unique: true                // rigged model → its own skeleton
    }

    // ---- Copy this template for your next model -------------------------
    // tree: {
    //   url: 'models/tree.glb',
    //   fitHeight: 4,
    //   rotationDeg: { x: 0, y: 45, z: 0 },
    //   anchor: 'bottom',
    //   castShadow: true,
    //   receiveShadow: true,
    //   collide: 1.2
    // },
    //
    // npc: {
    //   url: 'models/robot-npc.glb',
    //   fitHeight: 2.2,
    //   anchor: 'bottom',
    //   useAnimations: true,
    //   unique: true,          // rigged + animated → give each one its own copy
    //   interactive: true,
    //   label: 'talk'
    // }
  };

  // Sensible defaults so each entry only has to list what it changes.
  const DEFAULT_CONFIG = {
    enabled: true,
    scale: null,
    fitHeight: null,
    fitRadius: null,
    rotationDeg: { x: 0, y: 0, z: 0 },
    yOffset: 0,
    anchor: 'center',
    castShadow: true,
    receiveShadow: false,
    useAnimations: true,
    unique: false,
    collide: false,
    interactive: false,
    materialOverrides: null,
    tint: null,
    glow: null,
    glowIntensity: 0.8
  };

  /* ======================================================================
     2. INTERNAL STATE
     ====================================================================== */

  // name -> { status, promise, template, bounds, clips, config, error }
  const cache = new Map();

  // Every per-instance AnimationMixer, ticked once per frame by update().
  const mixers = [];

  // Used by update() so animation speed never depends on frame rate.
  const clock = new THREE.Clock();

  const TAG = '[models]';

  /* ======================================================================
     3. SMALL HELPERS
     ====================================================================== */

  function getConfig(name) {
    const raw = MODEL_CONFIG[name];
    if (!raw) {
      console.warn(TAG + ' "' + name + '" is not defined in MODEL_CONFIG.');
      return null;
    }
    // Merge defaults + entry. rotationDeg is merged separately so you can
    // write just { y: 90 } and still get x/z = 0.
    const merged = Object.assign({}, DEFAULT_CONFIG, raw, { name: name });
    merged.rotationDeg = Object.assign({ x: 0, y: 0, z: 0 }, raw.rotationDeg || {});
    if (raw.materialOverrides) {
      merged.materialOverrides = Object.assign({}, raw.materialOverrides);
    }
    return merged;
  }

  const DEG = Math.PI / 180;

  function toRadians(deg) {
    return {
      x: (deg.x || 0) * DEG,
      y: (deg.y || 0) * DEG,
      z: (deg.z || 0) * DEG
    };
  }

  // Does this object contain a skinned mesh (a rigged/animated model)?
  function hasSkinnedMesh(root) {
    let found = false;
    root.traverse(function (o) {
      if (o.isSkinnedMesh) found = true;
    });
    return found;
  }

  // Clone a rigged model so each copy has its own skeleton.
  // This is the same idea as THREE's SkeletonUtils.clone, kept inline so we
  // don't need to add another file.
  function cloneSkinned(source) {
    const sourceLookup = new Map();
    const cloneLookup = new Map();
    const clone = source.clone();

    (function parallelTraverse(a, b) {
      sourceLookup.set(b, a);
      cloneLookup.set(a, b);
      for (let i = 0; i < a.children.length; i++) {
        parallelTraverse(a.children[i], b.children[i]);
      }
    })(source, clone);

    clone.traverse(function (node) {
      if (!node.isSkinnedMesh) return;
      const sourceMesh = sourceLookup.get(node);
      if (!sourceMesh) return;
      node.skeleton = sourceMesh.skeleton.clone();
      node.bindMatrix.copy(sourceMesh.bindMatrix);
      node.skeleton.bones = sourceMesh.skeleton.bones.map(function (bone) {
        return cloneLookup.get(bone) || bone;
      });
      node.bind(node.skeleton, node.bindMatrix);
    });

    return clone;
  }

  // Apply optional tint / glow / material overrides to a CLONE's materials.
  // Materials are duplicated first, so the cached original is never changed.
  function applyMaterialOptions(root, cfg) {
    const hasOverrides = cfg.materialOverrides &&
      Object.keys(cfg.materialOverrides).length > 0;
    if (!cfg.tint && !cfg.glow && !hasOverrides) return;   // nothing to do

    root.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = mats.map(function (m) {
        const copy = m.clone();
        if (cfg.tint && copy.color) copy.color.set(cfg.tint);
        if (cfg.glow && copy.emissive) {
          copy.emissive.set(cfg.glow);
          copy.emissiveIntensity = cfg.glowIntensity;
        }
        if (hasOverrides) Object.assign(copy, cfg.materialOverrides);
        return copy;
      });
      o.material = Array.isArray(o.material) ? cloned : cloned[0];
    });
  }

  /* ======================================================================
     4. LOADING  (one request per model, cached forever)
     ====================================================================== */

  /**
   * Load a model by its MODEL_CONFIG name.
   * Always resolves — with the cache entry on success, or null on failure —
   * so callers never need a try/catch.
   */
  function load(name) {
    const cfg = getConfig(name);
    if (!cfg) return Promise.resolve(null);

    const existing = cache.get(name);
    if (existing) return existing.promise;

    const entry = {
      status: 'loading',
      promise: null,
      template: null,
      bounds: null,
      clips: [],
      config: cfg,
      error: null
    };
    cache.set(name, entry);

    entry.promise = new Promise(function (resolve) {
      // ---- graceful guards -------------------------------------------
      if (typeof THREE === 'undefined') {
        return fail('Three.js is not loaded.');
      }
      if (typeof THREE.GLTFLoader !== 'function') {
        return fail('GLTFLoader is not loaded (check the <script> tag order).');
      }

      const isFileProtocol = global.location && global.location.protocol === 'file:';
      if (isFileProtocol) {
        console.warn(
          TAG + ' The page is running from file:// — browsers block reading ' +
          'local .glb files that way, so this model may fail to load.\n' +
          '        Serve the folder instead, e.g.:\n' +
          '            cd "treasure-island" && python3 -m http.server 8000\n' +
          '        then open http://localhost:8000'
        );
      }

      const started = (global.performance && performance.now) ? performance.now() : Date.now();
      const loader = new THREE.GLTFLoader();

      loader.load(
        cfg.url,
        function onLoad(gltf) {
          const template = gltf.scene || (gltf.scenes && gltf.scenes[0]);
          if (!template) return fail('The file has no scene.');

          // Measure once: used for auto-scaling and for centring the model.
          const box = new THREE.Box3().setFromObject(template);
          const size = new THREE.Vector3();
          box.getSize(size);
          if (!isFinite(size.x) || size.y <= 0) {
            return fail('The model has no measurable size.');
          }

          entry.template = template;
          entry.bounds = box;
          entry.clips = gltf.animations || [];
          entry.status = 'ready';

          const ms = Math.round(((global.performance && performance.now) ? performance.now() : Date.now()) - started);
          console.log(
            TAG + ' loaded "' + name + '" in ' + ms + ' ms  ' +
            '(size ' + size.x.toFixed(2) + ' × ' + size.y.toFixed(2) + ' × ' + size.z.toFixed(2) +
            ', ' + entry.clips.length + ' animation clip' + (entry.clips.length === 1 ? '' : 's') + ')'
          );
          resolve(entry);
        },
        function onProgress(event) {
          if (!event || !event.total) return;
          const pct = Math.round((event.loaded / event.total) * 100);
          console.log(TAG + ' downloading "' + name + '" … ' + pct + '%');
        },
        function onError(err) {
          fail(err && err.message ? err.message : String(err));
        }
      );

      // Shared failure path: log something actionable, keep the primitive.
      function fail(reason) {
        entry.status = 'failed';
        entry.error = reason;
        console.error(
          TAG + ' ✗ could not load "' + name + '"\n' +
          '        file:   ' + cfg.url + '\n' +
          '        reason: ' + reason + '\n' +
          '        The game keeps using its built-in placeholder for this object.'
        );
        resolve(null);
      }
    });

    return entry.promise;
  }

  /** Load several models at once. */
  function preload(names) {
    return Promise.all(names.map(load));
  }

  /** 'loading' | 'ready' | 'failed' | 'idle' */
  function getStatus(name) {
    const entry = cache.get(name);
    if (!entry) return 'idle';
    return entry.status;
  }

  function isReady(name) {
    return getStatus(name) === 'ready';
  }

  /* ======================================================================
     5. INSTANCES  (clones of a cached model)
     ====================================================================== */

  /**
   * Create one instance of a loaded model.
   * Returns a THREE.Group, or null if the model is not ready / failed.
   *
   * options (optional, same names as MODEL_CONFIG):
   *     fitHeight, fitRadius, scale, rotationDeg, yOffset, anchor,
   *     castShadow, receiveShadow, tint, glow, glowIntensity, materialOverrides
   */
  function clone(name, options) {
    const entry = cache.get(name);
    if (!entry || entry.status !== 'ready') return null;

    const cfg = Object.assign({}, entry.config, options || {});
    cfg.rotationDeg = Object.assign({}, entry.config.rotationDeg,
      (options && options.rotationDeg) || {});

    const holder = new THREE.Group();
    holder.name = 'model:' + name;

    // --- the mesh itself ------------------------------------------------
    const source = entry.template;
    const isSkinned = hasSkinnedMesh(source);
    const model = (isSkinned || cfg.unique) ? cloneSkinned(source) : source.clone(true);
    model.name = name;

    // --- scale ----------------------------------------------------------
    const box = entry.bounds;
    const size = new THREE.Vector3();
    box.getSize(size);

    let scale = 1;
    if (typeof cfg.scale === 'number' && cfg.scale > 0) {
      scale = cfg.scale;
    } else if (typeof cfg.fitHeight === 'number' && cfg.fitHeight > 0) {
      scale = cfg.fitHeight / size.y;
    } else if (typeof cfg.fitRadius === 'number' && cfg.fitRadius > 0) {
      scale = (cfg.fitRadius * 2) / Math.max(size.x, size.z);
    }
    model.scale.setScalar(scale);

    // --- pivot: centre it on the holder, or stand it on the holder -----
    const centre = new THREE.Vector3();
    box.getCenter(centre);
    const pivotY = cfg.anchor === 'bottom' ? box.min.y : centre.y;
    // Move the model so its chosen anchor sits exactly on the holder origin.
    // (Offset is multiplied by the scale because the model was just scaled.)
    model.position.set(
      -centre.x * scale,
      -pivotY * scale + (cfg.yOffset || 0),
      -centre.z * scale
    );

    // --- rotation -------------------------------------------------------
    const rot = toRadians(cfg.rotationDeg);
    model.rotation.set(rot.x, rot.y, rot.z);

    // --- materials / shadows -------------------------------------------
    applyMaterialOptions(model, cfg);
    model.traverse(function (o) {
      if (!o.isMesh) return;
      o.castShadow = !!cfg.castShadow;
      o.receiveShadow = !!cfg.receiveShadow;
      // Models exported from Blender sometimes have frustum culling problems
      // when animated; keeping it on is fine for static props.
      if (isSkinned) o.frustumCulled = false;
    });

    holder.add(model);

    // --- animations -----------------------------------------------------
    if (cfg.useAnimations && entry.clips.length > 0) {
      const mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(entry.clips[0]).play();
      holder.userData.mixer = mixer;
      holder.userData.clipName = entry.clips[0].name || '(unnamed)';
      mixers.push(mixer);
    }

    holder.userData.modelName = name;
    // Hand the clips to the caller too: some objects (like the player robot)
    // run their own AnimationMixer so they can switch between idle/walk/use.
    holder.userData.clips = entry.clips;
    return holder;
  }

  /** Advance every animation mixer. Call once per frame with no arguments. */
  function update() {
    if (mixers.length === 0) return;
    // Clamp dt so a background tab (or a stutter) never makes an animation jump.
    const dt = Math.min(clock.getDelta(), 0.1);
    for (let i = 0; i < mixers.length; i++) {
      mixers[i].update(dt);
    }
  }

  /* ======================================================================
     6. CLEAN-UP
     --------------------------------------------------------------------
     Freeing GPU memory matters if you keep swapping models in and out.
     Only dispose a model when no instance of it is left in the scene.
     ====================================================================== */

  function disposeMaterial(mat) {
    if (!mat) return;
    for (const key in mat) {
      const value = mat[key];
      if (value && value.isTexture) value.dispose();
    }
    mat.dispose();
  }

  function dispose(name) {
    const entry = cache.get(name);
    if (!entry) return;
    if (entry.template) {
      entry.template.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(disposeMaterial);
        }
      });
    }
    // Drop any mixers that belonged to this model.
    for (let i = mixers.length - 1; i >= 0; i--) {
      if (mixers[i].getRoot().name === name) {
        mixers[i].stopAllAction();
        mixers.splice(i, 1);
      }
    }
    cache.delete(name);
  }

  function disposeAll() {
    Array.from(cache.keys()).forEach(dispose);
  }

  /* ======================================================================
     7. PUBLIC API
     ====================================================================== */

  global.ModelLibrary = {
    config: MODEL_CONFIG,
    load: load,
    preload: preload,
    clone: clone,
    update: update,
    isReady: isReady,
    getStatus: getStatus,
    dispose: dispose,
    disposeAll: disposeAll
  };

})(window);
