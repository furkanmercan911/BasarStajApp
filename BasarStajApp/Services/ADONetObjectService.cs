using BasarStajApp.DTOs;
using BasarStajApp.Responses;
using BasarStajApp.Interfaces;

namespace BasarStajApp.Services
{
    public class ADONetObjectService : IObjectService
    {
        private readonly string _connectionString;

        public ADONetObjectService(string connectionString)
        {
            _connectionString = connectionString;
        }

        public ApiResponse<List<ObjectReadDto>> GetAll()
        {
            throw new NotImplementedException();
        }

        public ApiResponse<ObjectReadDto> GetById(int id)
        {
            throw new NotImplementedException();
        }

        public ApiResponse<ObjectReadDto> Add(ObjectCreateDto dto)
        {
            throw new NotImplementedException();
        }

        public ApiResponse<List<ObjectReadDto>> AddRange(List<ObjectCreateDto> dtos)
        {
            throw new NotImplementedException();
        }

        public ApiResponse<ObjectReadDto> Update(int id, ObjectUpdateDto dto)
        {
            throw new NotImplementedException();
        }

        public ApiResponse<bool> Delete(int id)
        {
            throw new NotImplementedException();
        }
    }
}
