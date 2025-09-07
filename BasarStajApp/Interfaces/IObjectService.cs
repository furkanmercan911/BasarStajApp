using BasarStajApp.DTOs;
using BasarStajApp.Responses;

namespace BasarStajApp.Interfaces
{
    public interface IObjectService
    {
        ApiResponse<ObjectReadDto> GetById(int id);
        ApiResponse<List<ObjectReadDto>> GetAll();
        ApiResponse<ObjectReadDto> Add(ObjectCreateDto dto);
        ApiResponse<List<ObjectReadDto>> AddRange(List<ObjectCreateDto> dtos);
        ApiResponse<ObjectReadDto> Update(int id, ObjectUpdateDto dto);
        ApiResponse<bool> Delete(int id);
    }
}
