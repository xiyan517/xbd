<template>
  <el-table :data="tableData" stripe>
    <el-table-column prop="date" label="Date" width="180" />
    <el-table-column prop="name" label="Name" />
    <el-table-column prop="amount" label="Amount" width="180" />
  </el-table>
</template>

<script>
export default {
  data() {
    return {
      tableData: [
        { date: '2024-08-01', name: 'John Doe', amount: 1200 },
        { date: '2024-08-02', name: 'Jane Smith', amount: 800 },
        // 添加更多数据
      ],
    };
  },
};
</script>

<style scoped>
.el-table {
  width: 100%;
}
</style>
