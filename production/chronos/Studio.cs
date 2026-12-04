using System;
using System.IO;
using System.Threading.Tasks;
using System.Globalization;
using System.Numerics;

record Surface(Vector3 Albedo, float Metal, float Rough, int Finish);
record Part(int Group, int Material, Vector3 Pivot, float Turns, bool Oscillates,
    Vector3[] Points, Vector3[] Normals, int[] Triangles);
record Frame(string Path, int Width, int Height, Vector3 Camera, Vector3 Target,
    float Lens, float Roll, float FocusX, float FocusY, float LightAngle, float Exposure,
    float Time, float Explode, int Groups, int Metal, int Strap, int Background, bool Masks);

struct Sample
{
    public float Z;
    public Vector3 P, N, Local;
    public int Material;
}

readonly record struct Vertex(Vector2 XY, float InvZ, Vector3 P, Vector3 N, Vector3 Local);

sealed class Camera
{
    public readonly Vector3 Position, Right, Up, Ahead;
    public readonly float Focal, X, Y;

    public Camera(Frame frame)
    {
        Position = frame.Camera;
        Ahead = Vector3.Normalize(frame.Target - Position);
        var right = Vector3.Normalize(Vector3.Cross(Ahead, Vector3.UnitY));
        var up = Vector3.Cross(right, Ahead);
        float angle = frame.Roll * MathF.PI / 180;
        Right = right * MathF.Cos(angle) + up * MathF.Sin(angle);
        Up = up * MathF.Cos(angle) - right * MathF.Sin(angle);
        Focal = frame.Height * frame.Lens;
        X = frame.Width * frame.FocusX;
        Y = frame.Height * frame.FocusY;
    }

    public Vertex Project(Vector3 p, Vector3 n, Vector3 local)
    {
        var v = p - Position;
        float zi = 1 / Vector3.Dot(v, Ahead);
        return new(new(X + Focal * Vector3.Dot(v, Right) * zi,
                       Y - Focal * Vector3.Dot(v, Up) * zi), zi, p, n, local);
    }
}

sealed class Studio
{
    const int ShadowSize = 1040;
    static readonly float? ShadowVolume = float.TryParse(Environment.GetEnvironmentVariable("CHRONOS_SHADOW_VOLUME"),
        NumberStyles.Float, CultureInfo.InvariantCulture, out var volume) ? volume : null;
    const float Tau = MathF.PI * 2;
    static readonly Vector3 Warm = new(1f, .78f, .57f);
    static readonly Vector3 Cold = new(.67f, .82f, 1f);
    static readonly Vector3 Pearl = new(1f, .97f, .91f);
    static readonly Vector3 NearBlack = new(.0020f, .0027f, .0037f);
    static readonly float[] Separation = [-.65f, -.65f, .02f, .66f, 1.07f, 1.55f];
    readonly Surface[] materials;
    readonly Part[] parts;
    readonly Vector3[][] caseVariants;
    readonly Vector3[][] strapVariants;

    public Studio(string path)
    {
        using var br = new BinaryReader(File.OpenRead(path));
        Vector3 Read() => new(br.ReadSingle(), br.ReadSingle(), br.ReadSingle());
        int count = br.ReadInt32();
        materials = new Surface[count];
        for (int i = 0; i < count; i++)
            materials[i] = new(Read(), br.ReadSingle(), br.ReadSingle(), br.ReadInt32());

        Vector3[][] Variants()
        {
            var variants = new Vector3[br.ReadInt32()][];
            for (int i = 0; i < variants.Length; i++)
            {
                variants[i] = new Vector3[count];
                for (int m = 0; m < count; m++) variants[i][m] = Read();
            }
            return variants;
        }

        caseVariants = Variants();
        strapVariants = Variants();
        parts = new Part[br.ReadInt32()];
        for (int i = 0; i < parts.Length; i++)
        {
            int group = br.ReadInt32(), material = br.ReadInt32();
            Vector3 pivot = Read();
            float turns = br.ReadSingle();
            bool oscillates = br.ReadInt32() != 0;
            int vertexCount = br.ReadInt32(), indicesCount = br.ReadInt32();
            var positions = new Vector3[vertexCount];
            var normals = new Vector3[vertexCount];
            for (int j = 0; j < vertexCount; j++) positions[j] = Read();
            for (int j = 0; j < vertexCount; j++) normals[j] = Read();
            var indices = new int[indicesCount];
            for (int j = 0; j < indicesCount; j++) indices[j] = br.ReadInt32();
            parts[i] = new(group, material, pivot, turns, oscillates, positions, normals, indices);
        }
    }

    static Vector3 Rotate(Vector3 v, float a, float b) =>
        new(v.X * a - v.Y * b, v.X * b + v.Y * a, v.Z);

    static float Cross(Vector2 a, Vector2 b) => a.X * b.Y - a.Y * b.X;
    static float Saturate(float x) => Math.Clamp(x, 0, 1);
    static float Smooth(float x) { x = Saturate(x); return x * x * (3 - 2 * x); }
    static float Sq(float x) => x * x;

    public void Render(Frame frame)
    {
        var camera = new Camera(frame);
        int width = frame.Width, height = frame.Height;
        var opaque = new Sample[width * height];
        var glass = new Sample[width * height];
        bool reverse = camera.Position.Z < 0;
        float lightAngle = frame.LightAngle * MathF.PI / 180;
        var key = Vector3.Normalize(new Vector3(MathF.Sin(lightAngle), .70f, (reverse ? -1 : 1) * MathF.Cos(lightAngle)));
        var fill = Vector3.Normalize(new Vector3(.74f, -.36f, reverse ? -.67f : .67f));
        var rim = Vector3.Normalize(new Vector3(.45f, .76f, reverse ? .45f : -.45f));
        var strip = Vector3.Normalize(new Vector3(-.83f, -.13f, reverse ? .39f : -.39f));
        var shadowRight = Vector3.Normalize(Vector3.Cross(Vector3.UnitY, key));
        var shadowUp = Vector3.Cross(key, shadowRight);
        // Orient the shadow raster to the same key. Fit a tighter volume for macros.
        // CHRONOS_SHADOW_VOLUME (world units across the shadow raster) is an opt-in for close-ups; the default is unchanged.
        float shadowScale = ShadowSize / (ShadowVolume ?? (frame.Lens > 3.8f ? 94f : 152f));
        var shadow = new float[ShadowSize * ShadowSize];
        Array.Fill(shadow, float.NegativeInfinity);
        Vector2 ShadowXY(Vector3 p)
        {
            p -= frame.Target;
            return new(ShadowSize * .5f + Vector3.Dot(p, shadowRight) * shadowScale,
                       ShadowSize * .5f - Vector3.Dot(p, shadowUp) * shadowScale);
        }

        foreach (var part in parts)
        {
            if ((frame.Groups & (1 << part.Group)) == 0) continue;
            bool crystal = materials[part.Material].Finish == 6;
            float t = frame.Time;
            float rotation = part.Oscillates ? .54f * MathF.Sin(t * Tau * 1.75f) : part.Turns * t * Tau;
            float cos = MathF.Cos(rotation), sin = MathF.Sin(rotation);
            var translation = new Vector3(0, 0, frame.Explode * Separation[part.Group]);
            var vertices = new Vertex[part.Points.Length];
            var lightVertices = crystal ? null : new Vector2[vertices.Length];
            var lightZ = crystal ? null : new float[vertices.Length];

            for (int i = 0; i < vertices.Length; i++)
            {
                var p = part.Points[i];
                var n = part.Normals[i];
                var step = crystal && p.Z < 0 ? new Vector3(0, 0, -1.23f * frame.Explode) : translation;
                var q = Rotate(p - part.Pivot, cos, sin) + part.Pivot + step;
                var qNormal = Rotate(n, cos, sin);
                vertices[i] = camera.Project(q, qNormal, p);
                if (!crystal)
                {
                    lightVertices![i] = ShadowXY(q);
                    lightZ![i] = Vector3.Dot(q, key);
                }
            }

            var surface = crystal ? glass : opaque;
            var triangles = part.Triangles;
            for (int i = 0; i < triangles.Length; i += 3)
            {
                int a = triangles[i], b = triangles[i+1], c = triangles[i+2];
                if (lightVertices != null && lightZ != null)
                    RasterShadow(shadow, lightVertices[a], lightVertices[b], lightVertices[c],
                                 lightZ[a], lightZ[b], lightZ[c]);
                Raster(surface, width, height, vertices[a], vertices[b], vertices[c], part.Material, crystal);
            }
        }

        float Shadow(Vector3 point, float cosine)
        {
            var q = ShadowXY(point);
            int x = (int)q.X, y = (int)q.Y;
            if (x < 2 || y < 2 || x >= ShadowSize - 2 || y >= ShadowSize - 2) return 1;
            float z = Vector3.Dot(point, key) + .35f + (1 - cosine) * .32f;
            float fx = q.X - x, fy = q.Y - y;
            int j = y * ShadowSize + x;
            float Lit(int i) => z >= shadow[i] ? 1f : 0f;
            float a = Lit(j) * (1 - fx) + Lit(j + 1) * fx;
            float b = Lit(j + ShadowSize) * (1 - fx) + Lit(j + ShadowSize + 1) * fx;
            float core = a * (1 - fy) + b * fy;
            return .66f * core + .085f * (Lit(j - 1) + Lit(j + 2) + Lit(j - ShadowSize) + Lit(j + ShadowSize * 2));
        }

        var rgb = new byte[width * height * 3];
        var depth = frame.Masks ? new byte[width * height] : null;
        var silhouette = frame.Masks ? new byte[width * height] : null;
        Vector3[] caseColors = caseVariants[frame.Metal];
        Vector3[] strapColors = strapVariants[frame.Strap];
        float exposure = frame.Exposure;
        float maxDepth = Vector3.Distance(camera.Position, frame.Target);
        Parallel.For(0, height, y =>
        {
            for (int x = 0; x < width; x++)
            {
                int idx = y * width + x;
                ref var o = ref opaque[idx];
                ref var g = ref glass[idx];
                float nx = (x + .5f - width * .53f) / height;
                float ny = (y + .5f - height * .53f) / height;
                float glow = MathF.Exp(-2.5f * (Sq(nx - .12f) + Sq(ny * 1.25f)));
                float haze = frame.Background == 1 ? .018f : .009f;
                var color = NearBlack + new Vector3(.63f, .77f, 1f) * glow * haze;
                if (frame.Background == 2)
                    color = NearBlack + new Vector3(1.1f, .83f, .69f) * glow * .016f;
                else if (frame.Background == 3)
                    color = new Vector3(.012f, .015f, .019f);

                if (o.Z > 0)
                {
                    var mat = materials[o.Material];
                    Vector3 baseColor = caseColors[o.Material];
                    if (strapColors[o.Material] != mat.Albedo) baseColor = strapColors[o.Material];
                    var v = Vector3.Normalize(camera.Position - o.P);
                    var localKey = Vector3.Normalize(key - o.P * .009f);
                    var n = Vector3.Normalize(o.N);
                    if (Vector3.Dot(n, v) < 0) n = -n;
                    var local = o.Local;
                    var grain = Grain(local, n, mat.Finish, o.Z * camera.Focal);
                    n = grain.Normal;
                    baseColor *= grain.Value;
                    float rough = mat.Rough;
                    float diffuseKey = Saturate(Vector3.Dot(n, localKey));
                    float diffuseFill = Saturate(Vector3.Dot(n, fill));
                    float keyVisibility = diffuseKey > .03f ? Shadow(o.P, diffuseKey) : 0;
                    float access = Occlusion(opaque, width, height, x, y, n, o.P);

                    var reflected = Vector3.Reflect(-v, n);
                    float ndv = Saturate(Vector3.Dot(n, v));
                    var fresnel = Vector3.Lerp(new Vector3(.047f), baseColor, mat.Metal);
                    fresnel += (Vector3.One - fresnel) * MathF.Pow(1 - ndv, 5) * .69f;
                    float falloff = .58f + .46f * Smooth((Vector3.Dot(o.P,key) + 25) / 44);
                    Vector3 lighting = Pearl * (.055f + 1.02f * diffuseKey * keyVisibility * falloff)
                        + Warm * (.20f * diffuseFill) + Cold * (.31f * Saturate(Vector3.Dot(n, rim)));
                    // Metal gets broad reflected bounce as well as the shaped studio boxes.
                    color = lighting * baseColor * (1 - mat.Metal * .74f) * access;
                    var lights = Cold * (Panel(reflected, localKey, rough, .28f, .66f) * (2.45f * falloff * (.39f + .61f * keyVisibility)))
                        + Warm * (.58f * Panel(reflected, fill, rough, .37f, .60f))
                        + Pearl * (1.75f * Panel(reflected, rim, rough, .17f, .62f))
                        + Cold * (.63f * Panel(reflected, strip, rough, .16f, .77f));
                    color += fresnel * (lights + new Vector3(.063f, .071f, .084f)) * (.43f + .57f * access);
                    color *= exposure;
                }

                if (g.Z > o.Z + .0000003f)
                {
                    Vector3 v = Vector3.Normalize(camera.Position - g.P);
                    Vector3 n = Vector3.Normalize(g.N);
                    if (Vector3.Dot(n, v) < 0) n = -n;
                    Vector3 r = Vector3.Reflect(-v, n);
                    float ndv = Saturate(Vector3.Dot(n, v));
                    float fresnel = .033f + .46f * MathF.Pow(1 - ndv, 3.8f);
                    float lip = Saturate((g.P.Z > 0 ? 1 : -1) * n.Z);
                    float clar = .22f + .78f * Sq(1 - lip);
                    var reflection = Cold * (.48f * Panel(r, key, .035f, .22f, .66f))
                        + Pearl * (.85f * Panel(r, rim, .035f, .12f, .64f))
                        + Warm * (.25f * Panel(r, fill, .035f, .25f, .55f));
                    color *= new Vector3(.973f, .986f, .991f) * (1 - fresnel * .45f);
                    color += reflection * (fresnel + .022f) * clar * exposure;
                    if (frame.Explode > .2f && o.Z == 0)
                        color += Cold * (.021f + .116f * Sq(1 - ndv)) * Smooth(frame.Explode / 8);
                }
                float vignette = 1 - .17f * Saturate(Sq(nx) + Sq(ny));
                color *= vignette;
                // Stable stochastic quantization of the smooth dark background.
                uint hash = unchecked((uint)(x * 374761393 + y * 668265263));
                hash = unchecked((hash ^ (hash >> 13)) * 1274126177);
                float noise = ((hash >> 24) / 255f - .5f) * .68f;
                int i = idx * 3;
                rgb[i] = Encode(color.X, noise);
                rgb[i+1] = Encode(color.Y, noise);
                rgb[i+2] = Encode(color.Z, noise);
                if (depth != null && silhouette != null && o.Z > 0)
                {
                    depth[idx] = (byte)Math.Clamp(148f + 7.2f * (maxDepth - 1/o.Z), 6, 255);
                    silhouette[idx] = 255;
                }
            }
        });
        Save(frame.Path, $"P6\n{width} {height}\n255\n", rgb);
        if (depth != null && silhouette != null)
        {
            string root = System.IO.Path.ChangeExtension(frame.Path, null);
            Save(root + "-depth.pgm", $"P5\n{width} {height}\n255\n", depth);
            Save(root + "-mask.pgm", $"P5\n{width} {height}\n255\n", silhouette);
        }
    }

    static float Panel(Vector3 r, Vector3 light, float rough, float width, float height)
    {
        float fd = Vector3.Dot(r, light);
        if (fd < .04f) return 0;
        var right = Vector3.Normalize(Vector3.Cross(Vector3.UnitY, light));
        var up = Vector3.Cross(light, right);
        float edge = .09f + rough * .75f;
        float s = MathF.Abs(Vector3.Dot(r, right)) / fd;
        float t = MathF.Abs(Vector3.Dot(r, up)) / fd;
        float sx = Smooth((width + edge - s) / (edge * 2));
        float sy = Smooth((height + edge - t) / (edge * 2));
        return sx * sy * (1 - rough * .42f) + .18f * MathF.Pow(fd, 2 + 5 * (1 - rough));
    }

    static (float Value, Vector3 Normal) Grain(Vector3 p, Vector3 n, int finish, float pixels)
    {
        if (finish == 0) return (1, n);
        float radius = MathF.Sqrt(p.X * p.X + p.Y * p.Y);
        var tangent = radius < .01f ? Vector3.UnitX : new Vector3(-p.Y / radius, p.X / radius, 0);
        float f = finish switch
        {
            1 => MathF.Sin(p.Z * 33 + .7f * MathF.Sin(p.Y * 2.9f)) * .55f + .45f * MathF.Sin(p.Z * 17.3f + p.X * .18f),
            2 => MathF.Sin(radius * 54 + .4f * MathF.Sin(p.Y * 6.3f)) * .60f + .4f * MathF.Sin(radius * 20.2f),
            3 => MathF.Sin(p.X * 34 + MathF.Sin(p.Y * 28)) * MathF.Sin(p.Y * 33 + MathF.Sin(p.X * 24)),
            4 => MathF.Sin(p.X * 29 + MathF.Sin(p.Y * 36)) * MathF.Cos(p.Y * 24 + MathF.Sin(p.X * 31)),
            5 => MathF.Sin(p.X * 9.5f + p.Y * 3) * .46f + .54f * MathF.Sin(p.X * 29.4f + p.Y * .4f),
            _ => 0
        };
        float detail = Smooth((pixels - 5) / 16);
        float weight = finish == 3 ? .145f : finish == 5 ? .090f : .064f;
        return (1 + f * weight * detail, Vector3.Normalize(n + tangent * (.024f * f * detail)));
    }

    static float Occlusion(Sample[] data, int w, int h, int x, int y, Vector3 n, Vector3 p)
    {
        int blocked = 0;
        const int r = 3;
        if (x < r || x >= w - r || y < r || y >= h - r) return 1;
        int i = y * w + x;
        blocked += Probe(i + r);
        blocked += Probe(i - r);
        blocked += Probe(i + r * w);
        blocked += Probe(i - r * w);
        blocked += Probe(i + 2 * w + 2);
        blocked += Probe(i - 2 * w - 2);
        return 1 - blocked * .060f;
        int Probe(int j)
        {
            var s = data[j];
            var v = s.P - p;
            float d = v.LengthSquared();
            return s.Z > 0 && d < 9.0f && Vector3.Dot(n, v) > .12f + d * .038f ? 1 : 0;
        }
    }

    static byte Encode(float x, float noise)
    {
        x = MathF.Max(0, x);
        // Soft shoulder for speculars, with a toe to separate graphite and obsidian.
        x = x * (1.46f * x + .071f) / (x * (1.58f * x + .51f) + .092f);
        float s = x <= .0031308f ? 12.92f * x : 1.055f * MathF.Pow(x, 1 / 2.4f) - .055f;
        return (byte)Math.Clamp(s * 255 + .5f + noise, 0, 255);
    }

    static void Raster(Sample[] dst, int w, int h, Vertex a, Vertex b, Vertex c, int material, bool crystal)
    {
        if (a.InvZ <= 0 || b.InvZ <= 0 || c.InvZ <= 0) return;
        Vector2 ab = b.XY - a.XY, ac = c.XY - a.XY;
        float area = Cross(ab, ac);
        if (MathF.Abs(area) < .00001f || (crystal && area > 0)) return;
        int x0 = Math.Max(0, (int)MathF.Floor(MathF.Min(a.XY.X, MathF.Min(b.XY.X, c.XY.X))));
        int x1 = Math.Min(w - 1, (int)MathF.Ceiling(MathF.Max(a.XY.X, MathF.Max(b.XY.X, c.XY.X))));
        int y0 = Math.Max(0, (int)MathF.Floor(MathF.Min(a.XY.Y, MathF.Min(b.XY.Y, c.XY.Y))));
        int y1 = Math.Min(h - 1, (int)MathF.Ceiling(MathF.Max(a.XY.Y, MathF.Max(b.XY.Y, c.XY.Y))));
        float inverse = 1 / area;
        for (int y = y0; y <= y1; y++)
        {
            var p = new Vector2(x0 + .5f - a.XY.X, y + .5f - a.XY.Y);
            float bx = Cross(p, ac) * inverse, cx = Cross(ab, p) * inverse;
            float dxB = ac.Y * inverse, dxC = -ab.Y * inverse;
            int j = y * w + x0;
            for (int x = x0; x <= x1; x++, j++, bx += dxB, cx += dxC)
            {
                float ax = 1 - bx - cx;
                if (ax < -.00004f || bx < -.00004f || cx < -.00004f) continue;
                float az = a.InvZ * ax, bz = b.InvZ * bx, cz = c.InvZ * cx;
                float z = az + bz + cz;
                if (z <= dst[j].Z) continue;
                float iz = 1 / z;
                dst[j] = new Sample
                {
                    Z = z,
                    P = (a.P * az + b.P * bz + c.P * cz) * iz,
                    N = (a.N * az + b.N * bz + c.N * cz) * iz,
                    Local = (a.Local * az + b.Local * bz + c.Local * cz) * iz,
                    Material = material
                };
            }
        }
    }

    static void RasterShadow(float[] dst, Vector2 a, Vector2 b, Vector2 c, float za, float zb, float zc)
    {
        Vector2 ab = b - a, ac = c - a;
        float area = Cross(ab, ac);
        if (MathF.Abs(area) < .00001f) return;
        int x0 = Math.Max(0, (int)MathF.Floor(MathF.Min(a.X, MathF.Min(b.X, c.X))));
        int x1 = Math.Min(ShadowSize - 1, (int)MathF.Ceiling(MathF.Max(a.X, MathF.Max(b.X, c.X))));
        int y0 = Math.Max(0, (int)MathF.Floor(MathF.Min(a.Y, MathF.Min(b.Y, c.Y))));
        int y1 = Math.Min(ShadowSize - 1, (int)MathF.Ceiling(MathF.Max(a.Y, MathF.Max(b.Y, c.Y))));
        float inverse = 1 / area;
        for (int y = y0; y <= y1; y++)
        {
            var p = new Vector2(x0 + .5f - a.X, y + .5f - a.Y);
            float bx = Cross(p, ac) * inverse, cx = Cross(ab, p) * inverse;
            float dxB = ac.Y * inverse, dxC = -ab.Y * inverse;
            int j = y * ShadowSize + x0;
            for (int x = x0; x <= x1; x++, j++, bx += dxB, cx += dxC)
            {
                float ax = 1 - bx - cx;
                if (ax < 0 || bx < 0 || cx < 0) continue;
                float z = ax * za + bx * zb + cx * zc;
                if (z > dst[j]) dst[j] = z;
            }
        }
    }

    static void Save(string path, string header, byte[] data)
    {
        using var stream = File.Create(path);
        stream.Write(System.Text.Encoding.ASCII.GetBytes(header));
        stream.Write(data);
    }
}

static class Program
{
    static int Main(string[] args)
    {
        if (args.Length != 2)
        {
            Console.Error.WriteLine("Usage: Studio <scene.bin> <frame.tsv>");
            return 1;
        }
        var studio = new Studio(args[0]);
        int done = 0;
        foreach (var line in File.ReadLines(args[1]))
        {
            var c = line.Split('\t');
            int I(int i) => int.Parse(c[i], CultureInfo.InvariantCulture);
            float F(int i) => float.Parse(c[i], CultureInfo.InvariantCulture);
            Vector3 V(int i) => new(F(i), F(i+1), F(i+2));
            var frame = new Frame(c[0], I(1), I(2), V(3), V(6), F(9), F(10), F(11), F(12),
                F(13), F(14), F(15), F(16), I(17), I(18), I(19), I(20), I(21) == 1);
            studio.Render(frame);
            if (++done == 1 || done % 24 == 0) Console.WriteLine($"{done}: {frame.Path}");
        }
        return 0;
    }
}






