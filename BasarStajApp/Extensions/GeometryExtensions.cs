using NetTopologySuite.Geometries;
using NetTopologySuite.IO;

namespace BasarStajApp.Extensions
{
    public static class GeometryExtensions
    {
        private static readonly WKTReader _wktReader = new WKTReader();
        private static readonly WKTWriter _wktWriter = new WKTWriter();

        public static Geometry FromWkt(this string wkt)
        {
                    if (string.IsNullOrWhiteSpace(wkt))
            throw new ArgumentException("WKT string boş olamaz", nameof(wkt));

            try
            {
                return _wktReader.Read(wkt);
            }
            catch (Exception ex)
            {
                throw new ArgumentException($"Geçersiz WKT formatı: {wkt}", nameof(wkt), ex);
            }
        }

        public static string ToWkt(this Geometry geometry)
        {
                    if (geometry == null)
            throw new ArgumentNullException(nameof(geometry), "Geometri objesi null olamaz");

            return _wktWriter.Write(geometry);
        }

        public static bool IsValidWkt(this string wkt)
        {
            if (string.IsNullOrWhiteSpace(wkt))
                return false;

            try
            {
                _wktReader.Read(wkt);
                return true;
            }
            catch
            {
                return false;
            }
        }
    }
}

